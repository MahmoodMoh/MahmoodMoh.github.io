# electronics.lab — website maintenance

The public site is served by GitHub Pages from main. The visual editor is available at [editor.html](https://mahmoodmoh.github.io/editor.html).

## Edit content without changing code

1. Open the editor, edit your profile or projects and save a local draft.
2. Open Publish changes and download the changed JSON files.
3. In the GitHub repository replace those files (or paste their contents into the GitHub file editor), then commit to main.
4. Check the Pages deployment in Actions and refresh the website.

The editor does not authenticate to GitHub, upload data, or grant write access. Anyone can open it but only someone with repository write access can publish changes. Drafts are stored in the browser.

## File guide

| File | Purpose |
| --- | --- |
| index.html | Site structure |
| styles.css | Themes and layout |
| script.js | Data loading, animations, filters, language |
| profile.json | Personal details, portrait, contact links, CV |
| projects.json | Ordered project entries with English and Finnish content |
| translations.json | Static interface translations |
| editor.html / editor.css / editor.js | Visual editing workspace |
| assets/project-icons.svg | Shared engineering illustration sprite |
| assets/ | Upload photos and project images here |
| cv/ | Upload an approved public CV here |

For a portrait, upload assets/portrait.jpg and set photo in profile.json to assets/portrait.jpg. For a CV upload cv/resume.pdf and set cv to cv/resume.pdf. Leave fields blank to hide optional links. Do not publish sensitive information, third-party work or confidential documents without permission.

Use the deployed site for preview; opening index.html directly via file:// may block JSON requests. A local HTTP server also works.