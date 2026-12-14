# Claude instructions

Read AGENTS.md, docs/CONNECTIONS.md and docs/AGENT_RUNBOOK.md. This repo contains the same private planner used by ChatGPT/Codex. Connect through scripts/claude-mcp-bridge.mjs only after the owner privately supplies supported Site service access; a ChatGPT login cookie is not a Claude credential.

For job searches, first read the current saved resume/preferences via read_search_setup. Browse and verify current employer postings, then persist dated results through save_job_search with revision preconditions. Do not upload a resume to search engines or employers. Do not apply, send outreach, fabricate qualifications, or overwrite application records. Follow the runbook for missing resumes, paused searches, conflicts and retries.

Do not create a second Monday scheduler when the ChatGPT Site already has one. Claude setup does not automatically create a hosted schedule. State any unavailable credentials or tool access clearly.
