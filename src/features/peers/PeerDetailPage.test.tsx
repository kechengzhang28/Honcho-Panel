import { fireEvent, render, screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { MemoryRouter, Route, Routes } from "react-router";
import { expect, it } from "vitest";
import i18n from "@/i18n";
import { defaultApiOrigin } from "@/lib/honcho";
import { createQueryWrapper } from "@/test/query";
import { requests, server } from "@/test/setup";
import { PeerDetailPage } from "./PeerDetailPage";

const root = `${defaultApiOrigin}/v3/workspaces/team/peers`;

function renderPeer() {
  return render(
    <MemoryRouter initialEntries={["/workspaces/team/peers/alice"]}>
      <Routes>
        <Route path="/workspaces/:wid/peers/:pid" element={<PeerDetailPage />} />
      </Routes>
    </MemoryRouter>,
    { wrapper: createQueryWrapper() },
  );
}

it("distinguishes lookup failure from a missing peer without requesting its representation", async () => {
  await i18n.changeLanguage("zh-CN");
  server.use(http.post(`${root}/list`, () => HttpResponse.error()));
  const view = renderPeer();
  try {
    await screen.findByText(/无法连接到 Honcho 服务器/);
    server.use(http.post(`${root}/list`, () => HttpResponse.json({ items: [] })));
    fireEvent.click(screen.getByRole("button", { name: "重试" }));
    await screen.findByText("未找到实体");
    expect(screen.queryByRole("tab")).toBeNull();
    expect(requests.map((r) => new URL(r.url).pathname)).toEqual(
      Array(2).fill("/v3/workspaces/team/peers/list"),
    );
  } finally {
    view.unmount();
    await i18n.changeLanguage("en");
  }
});

it("keeps the draft during IME confirmation and sends once on ordinary Enter", async () => {
  server.use(
    http.post(`${root}/list`, () => HttpResponse.json({ items: [{ id: "alice" }] })),
    http.post(`${root}/alice/representation`, () =>
      HttpResponse.json({ representation: "Profile" }),
    ),
    http.post(`${root}/alice/chat`, () => HttpResponse.json({ content: "reply" })),
  );
  renderPeer();
  await screen.findByText("Profile");
  fireEvent.mouseDown(screen.getByRole("tab", { name: "Chat" }), { button: 0 });
  const input = screen.getByRole("textbox");
  fireEvent.change(input, { target: { value: "你好" } });
  fireEvent.keyDown(input, { key: "Enter", isComposing: true });
  fireEvent.keyDown(input, { key: "Enter", keyCode: 229 });
  screen.getByDisplayValue("你好");
  fireEvent.keyDown(input, { key: "Enter" });
  await screen.findByText("reply");
  expect(requests.filter((r) => r.url.endsWith("/chat"))).toHaveLength(1);
});

it.each([
  "success",
  "failure",
])("keeps an in-flight chat across tab switches on %s", async (outcome) => {
  const chat = `${root}/alice/chat`;
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  server.use(
    http.post(`${root}/list`, () => HttpResponse.json({ items: [{ id: "alice" }] })),
    http.post(`${root}/alice/representation`, () =>
      HttpResponse.json({ representation: "Profile" }),
    ),
    http.get(`${root}/alice/card`, () => HttpResponse.json({ peer_card: ["Reader"] })),
    http.post(chat, async () => {
      await pending;
      return outcome === "success"
        ? HttpResponse.json({ content: "Answer" })
        : HttpResponse.error();
    }),
  );
  renderPeer();
  await screen.findByText("Profile");
  const switchTab = (name: string) =>
    fireEvent.mouseDown(screen.getByRole("tab", { name }), { button: 0 });
  switchTab("Chat");
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "  Question  " } });
  fireEvent.click(screen.getByRole("button", { name: "Send" }));
  switchTab("Card");
  await screen.findByText("Reader");
  switchTab("Chat");
  const disabled = screen.getByRole("textbox").hasAttribute("disabled");
  release();
  if (outcome === "success") {
    await screen.findByText("Answer");
    screen.getByText("Question");
  } else {
    await screen.findByText(/Cannot reach/);
    expect(screen.getByRole("textbox")).toHaveProperty("value", "  Question  ");
    expect(screen.queryByText("Question", { selector: "p" })).toBeNull();
  }
  expect(disabled).toBe(true);
  expect(requests.filter((r) => r.url === chat)).toHaveLength(1);
});

it("restores a failed chat draft and sends it again only after explicit submission", async () => {
  const chat = `${root}/alice/chat`;
  server.use(
    http.post(`${root}/list`, () => HttpResponse.json({ items: [{ id: "alice" }] })),
    http.post(`${root}/alice/representation`, () =>
      HttpResponse.json({ representation: "Profile" }),
    ),
    http.post(chat, () => HttpResponse.error()),
  );
  renderPeer();
  await screen.findByText("Profile");
  fireEvent.mouseDown(screen.getByRole("tab", { name: "Chat" }), { button: 0 });
  const draft = "你好 & #? / 🐈";
  const input = screen.getByRole("textbox");
  fireEvent.change(input, { target: { value: draft } });
  fireEvent.keyDown(input, { key: "Enter" });
  fireEvent.keyDown(input, { key: "Enter" });
  await screen.findByText(/Cannot reach/);
  screen.getByDisplayValue(draft);
  expect(screen.queryByText(draft, { selector: "p" })).toBeNull();
  expect(requests.filter((r) => r.url === chat)).toHaveLength(1);
  server.use(http.post(chat, () => HttpResponse.json({ content: "reply" })));
  fireEvent.click(screen.getByRole("button", { name: "Send" }));
  await screen.findByText("reply");
  expect(screen.getAllByText(draft)).toHaveLength(1);
  expect(requests.filter((r) => r.url === chat)).toHaveLength(2);
});

it("preserves chat history, draft, and reasoning level across tab switches and clears chat", async () => {
  const bodies: unknown[] = [];
  server.use(
    http.post(`${root}/list`, () => HttpResponse.json({ items: [{ id: "alice" }] })),
    http.post(`${root}/alice/representation`, () =>
      HttpResponse.json({ representation: "Profile" }),
    ),
    http.get(`${root}/alice/card`, () => HttpResponse.json({ peer_card: ["Reader"] })),
    http.post(`${root}/alice/chat`, async ({ request }) => {
      bodies.push(await request.json());
      return HttpResponse.json({ content: "Detailed answer" });
    }),
  );
  renderPeer();
  await screen.findByText("Profile");
  fireEvent.mouseDown(screen.getByRole("tab", { name: "Chat" }), { button: 0 });
  fireEvent.click(screen.getByRole("button", { name: "High" }));
  const input = screen.getByRole("textbox");
  fireEvent.change(input, { target: { value: "Summarize goals" } });
  fireEvent.keyDown(input, { key: "Enter" });
  await screen.findByText("Detailed answer");
  expect(bodies).toEqual([expect.objectContaining({ reasoning_level: "high" })]);

  fireEvent.change(screen.getByRole("textbox"), { target: { value: "Unsent follow-up" } });
  fireEvent.mouseDown(screen.getByRole("tab", { name: "Card" }), { button: 0 });
  await screen.findByText("Reader");
  fireEvent.mouseDown(screen.getByRole("tab", { name: "Chat" }), { button: 0 });

  screen.getByText("Summarize goals");
  screen.getByText("Detailed answer");
  screen.getByDisplayValue("Unsent follow-up");
  expect(screen.getByRole("button", { name: "High" }).getAttribute("aria-pressed")).toBe("true");

  fireEvent.click(screen.getByRole("button", { name: "Clear chat" }));
  expect(screen.queryByText("Detailed answer")).toBeNull();
});
