# Private Employment Transition Site — Implementation Plan

## Required outcome

Build this repository into an owner-private ChatGPT Site connected to ChatGPT/Codex. Its primary workflow is: **the user uploads a resume, chooses job preferences, and an agent searches for matching jobs every Monday and saves a dated shortlist in the site.** The search must use the currently selected resume, not a generic occupation list. Include instructions for ChatGPT/Codex and Claude in this repository.

## Weekly resume-based job search

1. Add a Resume & search setup screen. Accept a resume and obtain readable text; show the extracted text for correction. Keep the original document and extracted text private. Let the user choose which resume is active.
2. Save job preferences: target roles, location/remote rules, employment type, compensation requirements, exclusions, and optional search notes. Distinguish required constraints from preferences. Do not infer protected personal traits from a resume.
3. Schedule the search for Mondays at 9:00 a.m. America/Los_Angeles (initial default). Record the timezone and allow the schedule to be changed or paused. Use a hosted task so the browser and this computer do not need to stay open.
4. At each run, load the active resume and latest preferences. If either the resume is absent/unreadable or the connection is unavailable, report the blocker without inventing matches or substituting generic jobs.
5. Search current public job postings, preferring employer career pages. Verify that links work and postings are open. Evaluate required qualifications and location/work-authorization constraints only from explicit user information. Do not submit the resume or personal contact details to job boards as part of searching.
6. Save a dated shortlist with title, employer, location, employment type, stated compensation, deadline when available, source URL, verification date, fit evidence from the resume, qualifications to confirm, and a suggested next action. Separate facts from inferred fit; do not invent experience, pay, or eligibility. Report fewer matches honestly when appropriate.
7. Deduplicate jobs and preserve existing application stages, notes, and follow-ups. Use a stable run key so retries update the same weekly issue instead of duplicating it. Allow an on-demand search from chat.
8. Show last successful search, resume used, and any failure or no-match result in the site. Never apply for jobs or send outreach automatically.

## Private storage and agent connection

- Move the hosted planner's source of truth from browser-only storage to persistent private storage; retain backup export/import and an explicit migration path for existing browser data.
- Keep the initial site owner-only. This is one private workspace; public multi-user registration and cross-user resume processing are outside the initial scope. A later shared version must isolate every user's records and search jobs.
- Expose authenticated MCP tools for reading the workspace/resume, updating week priorities and trackers, reading search preferences, and saving verified shortlist issues.
- Use revision checks to prevent a browser or agent from overwriting newer data. Avoid storing financial data or resumes in Git.
- Reuse the Sites-generated plugin for ChatGPT/Codex and verify an actual read/write/readback. Document any required user Install/Connect step.
- Document Claude access truthfully: ChatGPT Site sign-in does not automatically authenticate Claude. Provide a supported local MCP bridge with separately supplied private service access, and an export/import alternative. Never put service tokens in source or instructions examples containing real values.

## Implementation order

1. Preserve the current planner and backups; add shared validation and a Worker build.
2. Add private persistent storage, revision-safe browser synchronization, resume/preferences UI, and shortlist persistence.
3. Add MCP tools and test authentication, validation, revision conflicts, resume access, and repeated shortlist writes.
4. Publish privately, install/connect the generated plugin as needed, and verify persisted operations.
5. Verify unattended writer access; create and verify the Monday hosted schedule only after its required connection works. If no resume exists yet, the task must stop with a setup-needed result.
6. Commit user and developer instructions for ChatGPT/Codex and Claude; push the completed source and documentation to this repository.

## Acceptance checks

- The hosted site requires authorized access and is owner-private.
- A resume can be added and reviewed; the agent reads the same active resume and preferences as the UI.
- Browser and agent edits persist and stale writes return a conflict instead of losing newer data.
- A dated shortlist appears in the UI and tracking a role preserves application records.
- Monday timing, enabled/paused state, no-resume behavior, and retry behavior are documented and verified to the extent available.
- No resume, workspace backup, service token, or private financial assumptions are committed.
- ChatGPT/Codex and Claude setup steps clearly distinguish working connections from user steps still required.

## Implementation checkpoint — December 14, 2026

The private Site, shared storage, resume/preferences screen, MCP operations, Claude-compatible bridge and repository instructions have been implemented. Private publication succeeded. Service tool discovery and a real setup-needed outcome write/readback passed. Eleven automated tests and local PDF/DOCX upload checks passed. The hosted Monday schedule is enabled, with its first run on December 21 at 9:00 a.m. Pacific.

The owner still needs to sign in and save a real resume/preferences. The first actual job research and first scheduled cloud execution have not occurred. Claude application setup is documented and remains user-controlled. See DEPLOYMENT.md for exact verification limits and IDs.
