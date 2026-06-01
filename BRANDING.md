# Rare & Exotic — Brand Identity

The visual identity for the Training & Compliance platform. Everything here is
driven by tokens in `src/app/globals.css` and the components noted below, so it
stays consistent and is easy to evolve.

## Concept
**Premium botanical meets compliance.** A leaf set inside a seal/shield —
"exotic cultivation" paired with "audit-ready." Calm, confident, and modern.

## Logo
- Custom emblem: `src/components/logo-mark.tsx` (also the favicon at `src/app/icon.svg`).
- Wordmark + lockup: `src/components/brand.tsx` — "Rare & Exotic" in Fraunces with a
  gold "Training & Compliance" eyebrow.

## Palette — "Heirloom"
| Token | Light | Role |
| --- | --- | --- |
| Cultivar Emerald (`--primary`) | `#1f6f47` | Primary actions, links, focus |
| Canopy Forest (`--accent`) | `#14402b` | Brand panels, avatars, emphasis |
| Trichome Gold (`--gold`) | `#bd9a3c` | Premium accents, signatures, streaks |
| Bone (`--background`) | `#f6f4ec` | App background |
| Ink (`--foreground`) | `#16231a` | Text |
| Card (`--card`) | `#fffdf7` | Surfaces |

Dark mode (`.dark`) shifts to an obsidian-botanical base (`#0c1611`) with a
brighter emerald (`#3fae73`) and warm gold (`#d6b65a`).

Semantic tokens (`--success`, `--warning`, `--destructive`, `--muted`,
`--border`, `--ring`) are defined alongside these for status and UI states.

## Typography
- **Display:** Fraunces — refined, slightly exotic serif for headings & the wordmark.
- **Body / UI:** Inter — clean, legible, modern.
- Set in `src/app/layout.tsx`; referenced via `--font-display` and `--font-sans`.

## Voice
Encouraging and professional. "Grow your craft. Stay compliant." Training is
framed as craftsmanship and team pride, not a chore.

## Re-skinning
To match an external brand exactly, edit the hex values in `:root` / `.dark` in
`src/app/globals.css`, swap the fonts in `layout.tsx`, and update `logo-mark.tsx`
+ `icon.svg`. No component markup needs to change.
