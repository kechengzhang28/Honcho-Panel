export function checkRun(run, head) {
  if (run.headSha !== head || run.workflowName !== "CI" || run.conclusion !== "failure") {
    throw new Error("Expected a failed CI run for the checked-out commit.");
  }
  const failed = run.jobs.some((job) =>
    job.steps.some((step) => step.name === "Run npm run verify" && step.conclusion === "failure"),
  );
  if (!failed) throw new Error("Only failures in the verification step can be repaired.");
}

export function checkChanges(branch, head, current, files) {
  if (branch !== "dev" || head !== current) throw new Error("Branch or HEAD changed.");
  if (!files.length) throw new Error("No changes to verify.");
  const blocked = files.filter((path) => !/^(src|docs)\//.test(path));
  if (blocked.length) throw new Error(`Manual review required for: ${blocked.join(", ")}`);
}

export function runTask(mode, task, { agent, verify, inspect }) {
  const review = () => agent("review", task);
  if (mode === "review") return review();
  if (mode === "plan") return agent("plan", task);

  if (mode === "develop") {
    const plan = agent("plan", task);
    if (!plan.ready) throw new Error("Plan needs a human decision. See plan above.");
    agent("develop", { task, plan });
    inspect();
  } else if (mode !== "repair") throw new Error("Unknown mode");

  let failure = verify();
  if (mode === "repair" && !failure) throw new Error("CI failure did not reproduce locally.");
  for (let attempt = 1; failure && attempt <= 3; attempt++) {
    agent("repair", { task, attempt, failure });
    inspect();
    failure = verify();
  }
  if (failure) throw new Error("Verification still failing after three repair attempts.");
  inspect();
  return review();
}
