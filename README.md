# Employment Transition Starter

A browser-based workspace for weekly planning, income scenarios, job applications, contract leads, and outreach templates. Starts with empty financial assumptions, trackers, and schedules.

## Run locally

From the repository root, run:

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory public
```

Open [http://127.0.0.1:8000](http://127.0.0.1:8000). The app uses vanilla HTML, CSS, and JavaScript.

## Data

The planner and trackers save changes in your browser for the current origin. Use **Data & backup** to download or restore your own copy. Keep exported backups outside the repository.

The Job shortlist reads `public/shortlist.json`. To add an issue, use a date in `YYYY-MM-DD` format as a key under `issues` and set its value to an array of roles. Each role has these string fields:

- `category` (`teaching`, `creative`, or `web`)
- `title`, `company`, `location`, `employment`, `compensation`, `deadline`
- `priority` (`Priority` or `Also consider`), `fit`, `next`, and `url`

The newest dated issue appears by default. Select **Track application** to copy a role into your local tracker. The JSON file is served as a static asset. Use it only for information appropriate for everyone who can access the deployment. This starter has no hosted accounts or scheduled job searches.
