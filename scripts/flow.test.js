import { expect, it, vi } from "vitest";
import { checkChanges, checkRun, runTask } from "./flow.mjs";

const issue = { issue: { title: "Synthetic task" } };
function harness() {
  const agent = vi.fn(() => ({ ready: true }));
  const verify = vi.fn(() => null);
  const inspect = vi.fn();
  const stages = () => agent.mock.calls.map(([stage]) => stage);
  return { agent, verify, inspect, stages };
}

it("plans without implementation or verification", () => {
  const h = harness();
  runTask("plan", issue, h);
  expect(h.stages()).toEqual(["plan"]);
  expect(h.verify).not.toHaveBeenCalled();
});
it("stops ambiguous plans before writing", () => {
  const h = harness();
  h.agent.mockReturnValueOnce({ ready: false });
  expect(() => runTask("develop", issue, h)).toThrow("human decision");
  expect(h.stages()).toEqual(["plan"]);
});
it("checks each patch and gives the reviewer only the original task", () => {
  const h = harness();
  h.verify.mockReturnValueOnce("test failed");
  runTask("develop", issue, h);
  expect(h.stages()).toEqual(["plan", "develop", "repair", "review"]);
  expect(h.agent).toHaveBeenLastCalledWith("review", issue);
  expect(h.verify).toHaveBeenCalledTimes(2);
  expect(h.inspect.mock.invocationCallOrder[0]).toBeLessThan(h.verify.mock.invocationCallOrder[0]);
});
it("stops before running verification on an out-of-scope patch", () => {
  const h = harness();
  h.inspect.mockImplementation(() => checkChanges("dev", "a", "a", ["src/app.ts", "package.json"]));
  expect(() => runTask("develop", issue, h)).toThrow("package.json");
  expect(h.verify).not.toHaveBeenCalled();
});
it("does not edit on a green local run", () => {
  const h = harness();
  expect(() => runTask("repair", {}, h)).toThrow("did not reproduce");
  expect(h.stages()).toEqual([]);
});
it("limits repeated failures to three repairs", () => {
  const h = harness();
  h.verify.mockReturnValue("failure");
  expect(() => runTask("repair", {}, h)).toThrow("three repair attempts");
  expect(h.stages()).toEqual(["repair", "repair", "repair"]);
  expect(h.verify).toHaveBeenCalledTimes(4);
});
it("checks branch, commit, and files before accepting changes", () => {
  expect(() => checkChanges("main", "a", "a", ["src/file.ts"])).toThrow();
  expect(() => checkChanges("dev", "a", "b", ["src/file.ts"])).toThrow();
  expect(() => checkChanges("dev", "a", "a", [])).toThrow();
  checkChanges("dev", "a", "a", ["docs/test.md", "src/file.ts"]);
});
it("rejects stale CI runs, other workflows and installation failures", () => {
  const run = {
    workflowName: "CI",
    headSha: "a",
    conclusion: "failure",
    jobs: [{ steps: [{ name: "Run npm run verify", conclusion: "failure" }] }],
  };
  checkRun(run, "a");
  expect(() => checkRun(run, "b")).toThrow();
  expect(() => checkRun({ ...run, workflowName: "Release" }, "a")).toThrow();
  expect(() =>
    checkRun({ ...run, jobs: [{ steps: [{ name: "Run npm ci", conclusion: "failure" }] }] }, "a"),
  ).toThrow();
});
