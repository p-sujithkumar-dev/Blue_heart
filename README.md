# Blue Heart Portfolio

## Folder structure

- `index.html` — main portfolio page
- `README.md` — project documentation
- `data/` — one JSON file per content section
- `Scripts/Script.js` — portfolio logic and JSON loader
- `Style/Style.css` — styles
- `pages/` — Internship, Certificate, Project and Achievement pages
- `asset/` — certificates, profile images, logos and other images

## Section-wise JSON files

Each section is stored separately in `data/`: `profile.json`, `home.json`, `availability.json`, `roles.json`, `resume.json`, `ticker.json`, `about.json`, `skills.json`, `projects.json`, `github.json`, `education.json`, `certificates.json`, `internship.json`, `achievement.json`, `contact.json`, `footer.json`, and `paths.json`.

Edit only the relevant JSON file when updating that section. Keep valid JSON syntax (double quotes, commas between properties, and no trailing comma). The site loads all section files together.

## Run locally

Open the project folder in VS Code and use Live Server. Do not open `index.html` directly with `file://`, because browser security can block JSON fetch requests. GitHub Pages also serves the JSON files correctly.

## GitHub Pages

Keep `index.html` at the repository root. In GitHub, open **Settings → Pages**, choose **Deploy from a branch**, select `main` and `/(root)`, then save.
