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
