# Connect the private planner to an agent

## Open and set up the site

Site: https://employment-transition-workspace.jack-o-might-3179.chatgpt.site

1. Open the private site and sign in with the owning ChatGPT account.
2. Choose **Resume & search setup**. Upload PDF, DOCX, TXT or Markdown, or paste resume text. Review extraction before clicking **Save resume & search preferences**. Scanned PDFs need pasted text. Original files stay on your computer; the saved text is private hosted data.
3. Enter target roles, location/remote rules, employment type, compensation requirements and exclusions. Separate required constraints from preferences. Leave unknown information blank.
4. Keep **Enable resume-based searches** checked. The intended weekly search is Monday at 9:00 a.m. America/Los_Angeles; see [deployment status](DEPLOYMENT.md) for whether the hosted schedule is actually enabled. This checkbox gates search work; ask the agent to change/pause the actual schedule.
5. Read results in **Job shortlist**. **Track application** opens a record for review and saving. Nothing submits a job application automatically.

The site is one owner-private workspace, not a public app with multiple users. Sharing it or changing its audience requires a separate data-isolation design.

## ChatGPT and Codex

Publishing an MCP-enabled ChatGPT Site creates a private plugin for its owner. Use this generated plugin rather than making a separate custom plugin or pasting credentials.

1. In ChatGPT/Codex, open Plugins → Personal → Created by you and locate **Employment Transition**. Install or Connect it if prompted. The authoring conversation may show the connection card automatically.
2. If the tools do not appear, open a new chat with the plugin enabled. Tell the agent which site to use.
3. Ask: “Read the agent instructions and my search setup from Employment Transition. Tell me whether my resume and preferences are ready.” This should call `read_agent_instructions` and `read_search_setup`; a visual inspection alone does not verify the tool connection.
4. Ask: “Find current jobs matching my saved resume and required preferences, save this week's shortlist, and verify it was saved.” The agent needs web research tools as well as the planner plugin. Follow [the runbook](AGENT_RUNBOOK.md).
5. For planner edits, ask “Add these priorities to this week in Employment Transition.” The agent reads the current revision, saves your intended edit while preserving unrelated records, and reads it back.

Do not create a second weekly search if the linked hosted schedule already exists. Normal searches update the database; they do not require a repository push or redeployment. The site can be closed while a hosted task runs. Connection or resume problems must produce a setup-needed/blocked result, never invented jobs.

## Claude Code: local MCP bridge

Claude is a separate service. The Sites-generated ChatGPT plugin and ChatGPT sign-in do not automatically authenticate Claude. This repository includes a Node.js stdio bridge for an owner who separately provisions authorized Site service access. The bridge uses `/agent/mcp` with the supported Sites service-access header; the native plugin uses `/mcp`. The bridge is tested locally; live Claude access requires your credential and an actual Claude connection test.

1. Clone this repo and install Node.js 22.13 or newer (Node 24 LTS is recommended). The bridge itself uses only Node built-ins and does not need npm dependencies.
2. Explicitly ask the Site owner’s ChatGPT/Codex agent to obtain **service access for Claude**. It should inspect the Site’s supported service-access options, use existing authorized access when available, and request token generation only when you explicitly authorize it. A token must be supplied privately; never paste it into this repository, a URL, issue, or commit. Existing service access is available from the owning Site’s metadata in this deployment; obtain it through that authorized tool, never from the repository. If supported service access is unavailable, use the backup workflow below instead.
3. In a private terminal session, set `EMPLOYMENT_SITE_URL` to the HTTPS site origin above and set `EMPLOYMENT_SITE_TOKEN` to the supported Site service credential through a private secret manager/environment. Do not paste a real token into command history or a checked-in config. Service access can read/write the owner workspace; revoke/rotate it if exposed.
4. Register the bridge in your own Claude Code configuration (replace the path):

   ```sh
   claude mcp add --transport stdio --scope user employment-transition -- node /absolute/path/employment-transition-starter/scripts/claude-mcp-bridge.mjs
   ```

   Launch Claude Code from an environment that supplies those two variables to the bridge. Use `/mcp` to inspect connection status.
5. Ask Claude to call `read_agent_instructions` and `read_search_setup`. Then test a user-authorized reversible edit and read it back. Do not mark the live integration verified until this works.
6. Claude should read [CLAUDE.md](../CLAUDE.md). Use the same revision-safe tools and runbook as ChatGPT. The bridge supplies no search engine or scheduler; Claude needs its own browsing capability. Keep only one weekly scheduler, normally the hosted Site schedule.

Claude Desktop local MCP setup varies by release and organization policy. If its local MCP settings accept a stdio command, use `node` plus this bridge's absolute path and supply the same two environment variables privately. Follow Anthropic’s current local-server/extension instructions; this repo does not install or configure Claude Desktop for you. The `.chatgpt.site/mcp` URL alone is **not** an authenticated Claude web connector, and this app does not implement a separate OAuth flow for claude.ai.

Official references (checked December 14, 2026):

- [Claude Code MCP setup](https://code.claude.com/docs/en/mcp)
- [Local MCP servers on Claude Desktop](https://support.claude.com/en/articles/10949351-getting-started-with-local-mcp-servers-on-claude-desktop)
- [Remote connectors in Claude](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp)

## Backup workflow without a live connector

Use **Data & backup → Download backup** for planner JSON. Share a chosen copy with the agent only when you want that service to process it; review edits before restoring. The planner backup excludes resume text/search preferences and shortlist history. Copy only the resume text/settings you intend to share separately. Keep all exports outside the repo. Restore replaces the planner and its hosted copy when connected; it does not change the resume or shortlist.

To migrate earlier browser-only data, export from the old origin and restore it in the hosted site. Different origins have different localStorage. No data from an earlier ChatGPT artifact or other browser is recovered automatically.

## Developer setup and publication

```sh
npm ci
npm run build
npm test
npm run dev
```

The dev server runs at `http://127.0.0.1:8001`, simulates signed-in API access and uses temporary in-memory SQLite. Never expose it publicly; it is not a live authenticated Site. Static-only preview remains `python3 -m http.server 8000 --bind 127.0.0.1 --directory public`; its planner stays browser-local and its resume setup does not connect to hosted storage.

The Worker build embeds static assets and locally bundled PDF/DOCX extraction. `.openai/hosting.json` declares the existing Site ID, D1 binding `DB`, and `mcp` capability. `drizzle/` holds append-only schema migrations. Deploy using the Sites skill: inspect the existing Site and owner-private audience, obtain source write access, synchronize source, build/test/package from the exact commit, publish privately, then verify status. Never change the audience to work around authentication. Never commit generated assets, live DB contents or credentials.

Before making a scheduled task, verify the intended unattended writer with a real write and readback; fetch linked automations to avoid duplicates. See the runbook for the task prompt and guardrails.
