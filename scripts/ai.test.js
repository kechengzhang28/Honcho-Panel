import { writeFileSync } from "node:fs";
import { expect, it, vi } from "vitest";

const spawn = vi.hoisted(() => vi.fn());
vi.mock("node:child_process", () => ({ default: { spawnSync: spawn }, spawnSync: spawn }));

it("routes a synthetic issue through planning, edits, verification and isolated review", async () => {
  const modes = [];
  let edited = false;
  const title = "Synthetic issue; $()";
  spawn.mockImplementation((program, args, options) => {
    let stdout = "";
    if (program === "git") {
      if (args[0] === "branch") stdout = "dev";
      if (args[0] === "rev-parse") stdout = "abc";
      if (args[0] === "ls-files" && edited) stdout = "src/new.ts\0";
    } else if (program === "gh") {
      expect(args.slice(0, 3)).toEqual(["issue", "view", "42"]);
      stdout = JSON.stringify({ title, state: "OPEN" });
    } else if (program === "codex") {
      expect(args).toContain("--ephemeral");
      expect(args.join(" ")).not.toContain(title);
      expect(options.input).toContain(title);
      const mode = args[args.indexOf("--sandbox") + 1];
      modes.push(mode);
      if (mode === "workspace-write") edited = true;
      const plan = { ready: true, questions: [], steps: [{ change: "synthetic" }] };
      writeFileSync(
        args[args.indexOf("-o") + 1],
        args.includes("--output-schema") ? JSON.stringify(plan) : "done",
      );
    } else {
      expect(program).toBe(process.execPath);
      expect(args.slice(-2)).toEqual(["run", "verify"]);
      modes.push("verify");
    }
    return { status: 0, stdout, stderr: "" };
  });
  const argv = process.argv;
  const exit = process.exitCode;
  const log = vi.spyOn(console, "log").mockImplementation(() => {});
  try {
    process.argv = ["node", "scripts/ai.mjs", "develop", "42"];
    await import("./ai.mjs");
    expect(process.exitCode).toBe(exit);
    expect(modes).toEqual(["read-only", "workspace-write", "verify", "read-only"]);
  } finally {
    log.mockRestore();
    process.argv = argv;
    process.exitCode = exit;
  }
});
