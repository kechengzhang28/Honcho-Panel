# Roadmap

## Self-hosted Honcho diagnostics

**Deferred · No target release**

Explore how the panel could help operators diagnose failures on their own
Honcho servers. The [current browser-only architecture](docs/ARCHITECTURE.md)
stays in place. Honcho Cloud compatibility is outside the scope of this proposal.

### Available today

Overview groups failed work by session when the server reports failure counts. It links a session only after matching its public ID. Unresolved UIDs and failures without session details can still appear. These records do not include individual task logs.

### Proposed first use case

Show one entry per failed work unit, with its task ID, type and creation time.
Opening an entry would show a redacted error and links to the associated session
and message when available. The [queue API](docs/API.md#queue) currently exposes
aggregate counts. Those counts alone cannot identify individual failures.

### Questions to revisit

- Can an upstream API provide task details across supported Honcho versions?
- If needed, could an optional local service provide same-origin API access and
  read-only diagnostics across CLI, Docker Compose and source deployments?
- How would that service enforce workspace isolation, handle schema changes and
  protect credentials and conversation content? Keep writes on the Honcho API
  and avoid granting access to the Docker socket.

Service health, Deriver logs and model configuration could follow if the
operational benefits justify the additional deployment and maintenance work.
