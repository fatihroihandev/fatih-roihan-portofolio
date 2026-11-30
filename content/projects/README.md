# Portfolio projects

Each project is one JSON file in this folder: `content/projects/<slug>.json`.
`node scripts/publish.mjs` (or the GitHub Action on push) turns them into:

- `/portfolio/` and `/id/portfolio/` — the hub with filters
- `/portfolio/<slug>/` and `/id/portfolio/<slug>/` — one case study per project
- the featured cards on the homepage (`featured: true`, at most 6, in `order`)
- the sitemap entries

Do not edit the generated HTML; edit the JSON and rebuild.

## Fields

| Field | Required | Notes |
| --- | --- | --- |
| `slug` | yes | kebab-case, must equal the file name. Changing it changes the URL. |
| `order` | yes | Sort order (1 = first). |
| `featured` | no | `true` shows the project on the homepage (first 6 by `order`). |
| `category` | yes | Filter group: `client`, `enterprise` or `saas`. |
| `kind` | yes | Badge: `client`, `enterprise`, `saas` or `personal`. |
| `status` | no | `live`, `in-development`, `internal`, `prototype` or `""`. |
| `confidential` | no | `true` shows the NDA badge and notice, and no screenshots should be added. |
| `year` | no | Shown in the meta row when filled, e.g. `"2025"`. |
| `updatedAt` | yes | `YYYY-MM-DD`. Update it whenever you change the file (used for the sitemap). |
| `stack` | yes | Array of technologies, e.g. `["Laravel", "MySQL"]`. Empty array hides the section. |
| `links.live` / `links.repo` | no | Full URLs. Empty strings hide the buttons. |
| `whatsappMessage` | no | A `contact.whatsapp.*` key from `assets/js/translations.js`. |
| `cover` | no | Image object (below) or `null` for the typographic cover. |
| `gallery` | no | Array of image objects. Empty array hides the section. |
| `en` / `id` | yes | Text per language (below). |

### Text per language (`en` and `id`)

| Field | Notes |
| --- | --- |
| `title` | Project name. |
| `summary` | One or two sentences. Used on cards, in the hero and as the meta description. |
| `problem` | "Context": the situation or problem before the project. |
| `built` | "What I built". Hidden when identical to `summary`. |
| `role` | Your role, e.g. "Design and development". |
| `tags` | 2–3 short labels for the card. |
| `features` | Key features. `en` and `id` must have the same number of items. |
| `outcome` | Optional. Only real, verifiable results (numbers you can back up). Empty hides the section. |

### Image object

```json
{
    "src": "assets/images/projects/my-project-cover.webp",
    "width": 1600,
    "height": 1000,
    "alt": { "en": "Dashboard of ...", "id": "Dashboard ..." },
    "caption": { "en": "Optional caption", "id": "Keterangan opsional" }
}
```

Put image files in `assets/images/projects/`. Use WebP, about 1600px wide.
Never upload screenshots that show company names, real data, or anything covered by an NDA.

## Adding a project

1. Copy an existing file, rename it to the new slug, and change `slug` inside.
2. Fill in the fields above and set `updatedAt` to today.
3. Run `node scripts/publish.mjs` and open `/portfolio/<slug>/` locally.
