# Deployment and connection status

Verified December 14, 2026.

- Private Site: https://employment-transition-workspace.jack-o-might-3179.chatgpt.site
- Site project: `appgprj_6b20687a22008191827da550cba861c3`
- Published runtime source: `75d0e054f2edbb309ba64722c34c5e2c3944b6c2`
- Deployment: `appgdep_6b206ca7668c819180d92b9429d46d08` — succeeded, MCP enabled.
- Access: owner-only custom policy; no additional users or groups. Anonymous agent requests return HTTP 401.
- ChatGPT plugin: `plugin_asdk_app_sites_4de14a99d77c8191b5b9e723e4533057` — installed. New tools may require a new chat to appear in a previously opened conversation.
- Agent service endpoint: `/agent/mcp`. Authenticated tool discovery and a real initial setup-needed status write/readback passed. The native plugin uses `/mcp`; the platform MCP OAuth gateway does not accept the service bypass header at that path.
- Hosted automation: `Automation_0ec17e20bfa08191b1504759252ad71c` — enabled and linked to this Site.
- Timing: every Monday at 9:00 a.m. `America/Los_Angeles`. First scheduled run: **December 21, 2026, 9:00 a.m. Pacific**. This task runs in the cloud, without leaving the local preview running.
- Current setup: no real resume supplied; the initial status asks the owner to save a resume and preferences. No real job-search run has occurred, and the first scheduled execution has not occurred yet.

## Validation

Eleven automated tests pass: persistence and stale revisions, resume prerequisites, paused searches, repeated weekly writes, URL/date validation, browser API authentication and same-origin mutations, MCP responses, and stdio bridge initialization/credential handling. Build and JavaScript syntax checks pass. npm reported zero known vulnerabilities after pinning an unaffected PDF parser version.

Local browser checks passed for resume text saving and reload, PDF and DOCX text extraction using fictional fixtures, and shortlist loading. The hosted sign-in gate was verified. The owning account requires an interactive sign-in before the hosted browser UI can be exercised under that identity; its authenticated browser UI has not been verified. Private hosted data operations were independently verified through supported service access.

Claude-compatible stdio bridge initialization is tested locally. Its live authenticated discovery and runbook read were also verified against this Site. The Claude application itself is not configured or tested; the owner must privately supply its credential/environment and follow [the connection guide](CONNECTIONS.md). No credential is stored in this repository.

The private API and its same-date weekly outcome path have been exercised. A fresh scheduled cloud run has not yet executed; the schedule uses the maintained hosted runbook and existing supported service-access acquisition. Treat future authentication or research failures as blockers, never as successful searches with invented postings.
