# Seed Content for Rare & Exotic Farms Training Platform

This directory holds starter learning content that is seeded into the platform's
database on setup. It gives staff a baseline library of training resources across
the core areas a licensed cannabis cultivation business needs to operate
compliantly.

## Files

- **`seed-resources.json`** — the seed data. A single JSON object with two arrays:
  - `categories` — the five learning categories.
  - `resources` — individual learning items, each tied to a category by `category_slug`.

## Categories

| Slug | Name | Focus |
| --- | --- | --- |
| `sop-manual` | SOP Manual | Day-to-day standard operating procedures: propagation, feeding, IPM, harvest, trimming, sanitation, waste destruction, batch tagging. |
| `dutchie` | Dutchie POS & Seed-to-Sale | Using Dutchie and seed-to-sale tracking, inventory reconciliation, plant movements, and METRC integration concepts. |
| `audit-compliance` | Audit & Compliance | State inspections, recordkeeping/retention, chain of custody, label compliance, common violations, visitor control. |
| `cultivation` | Cultivation Best Practices | Environmental control (VPD, temp/humidity), lighting (PPFD/DLI/photoperiod), drying/curing, genetics handling. |
| `safety` | Health & Safety | PPE, chemical handling and SDS, CO2 and electrical safety, emergency and incident response. |

## Resource shape

Each resource object has:

- `title` — display title.
- `category_slug` — must match one of the category slugs above.
- `type` — one of `article`, `video`, `link`, or `document`.
- `url` — a real, publicly reachable URL, or `null` when the content is self-contained.
- `estimated_minutes` — rough time to complete.
- `summary` — one or two sentence overview.
- `body_markdown` — for `article` types, a full training article in markdown
  (headings, bullets, key takeaways). For other types, a short markdown intro
  describing what the learner will find at the linked resource and what to focus on.
- `tags` — keywords for search and filtering.

## Content notes

- Articles are original, instructional starter content written for general training use.
- Regulatory statements are intentionally kept general because specific rules
  (tagging triggers, waste ratios, retention periods, label fields, exposure limits,
  etc.) vary by state and jurisdiction. Each affected article includes a note
  reminding readers to confirm their local requirements.
- No fabricated statistics or legal citations are included.
- The only external URL used is the Dutchie support site; all other resources are
  self-contained (`url: null`) so they render fully inside the platform.

## Seeding

Load `seed-resources.json`, upsert the `categories` first (keyed by `slug`), then
insert each `resource`, resolving `category_slug` to the corresponding category
record.
