# Employment Transition Starter

A browser-based workspace for weekly planning, income scenarios, job applications, contract leads, and outreach templates. The hosted version adds private shared storage, resume-based Monday job searches and agent tools. Starts with empty financial assumptions, trackers, resumes and schedules.

## Private ChatGPT Site and agent connection

Open the [private planner](https://employment-transition-workspace.jack-o-might-3179.chatgpt.site). Save a resume and job preferences in **Resume & search setup**. The intended weekly workflow searches current postings every Monday using the active resume, then saves a verified shortlist. It never submits applications.

- [Setup for ChatGPT/Codex and Claude](docs/CONNECTIONS.md)
- [Implementation plan](docs/IMPLEMENTATION_PLAN.md)
- [Agent search runbook](docs/AGENT_RUNBOOK.md)
- [Live deployment and schedule status](docs/DEPLOYMENT.md)

For a full local API simulation, use Node 22.13+ or Node 24 LTS, then `npm ci`, `npm run build`, `npm test`, and `npm run dev`. Its data is temporary and it does not run the hosted schedule.

## Run the browser-only version locally

From the repository root, run:

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory public
```

Open [http://127.0.0.1:8000](http://127.0.0.1:8000). The app uses vanilla HTML, CSS, and JavaScript.

## Data

The hosted planner and search setup save to private persistent storage. The browser-only version saves planner changes in your browser for the current origin. Use **Data & backup** to download or restore your own copy. Keep exported backups outside the repository.

The browser-only Job shortlist reads `public/shortlist.json`. The hosted shortlist is stored in D1 and updated through authenticated agent tools. To add an issue, use a date in `YYYY-MM-DD` format as a key under `issues` and set its value to an array of roles. Each role has these string fields:

- `category` (`teaching`, `creative`, or `web`)
- `title`, `company`, `location`, `employment`, `compensation`, `deadline`
- `priority` (`Priority` or `Also consider`), `fit`, `next`, and `url`

The newest dated issue appears by default. Select **Track application** to copy a role into your local tracker. The JSON file is served as a static asset. Use it only for information appropriate for everyone who can access the deployment. The static preview has no hosted accounts or scheduled job searches. The private hosted version uses ChatGPT Sites authentication and a separately verified linked schedule.
