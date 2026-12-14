# Repository instructions for agents

Read docs/IMPLEMENTATION_PLAN.md for the intended behavior and docs/AGENT_RUNBOOK.md for live workspace operations. Read docs/CONNECTIONS.md before changing hosting or agent configuration.

Keep the Site owner-private. The MCP endpoint relies on Sites authentication and that owner-only boundary. Public/multi-user hosting requires a separate authorization design. Never commit resumes, planner exports, financial values, tokens, .env files or generated assets.

Use npm ci, npm test and npm run build for source verification. Tests must cover persisted writes, stale-revision conflicts and resume-based search guardrails. Preserve backward-compatible planner JSON backups. Database schema changes are append-only SQL migrations under drizzle/; do not create schema in request handlers.

Use the Sites-generated plugin for ChatGPT/Codex. For ordinary job-search runs, read the current resume/preferences, research public postings, save through tools, and verify readback; do not edit source, republish, send messages, or submit applications.

Keep tool descriptions accurate. Claude credentials and its local configuration are user-managed and must stay outside this repository. Do not claim an integration or scheduled run was verified unless it actually was.
