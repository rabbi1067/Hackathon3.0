# Asset Sources — ShrutiSathi

Every bundled visual asset, where it came from, and where it is used.
Verified against `frontend/public/`, `frontend/src/app/layout.tsx`, and
`frontend/package.json`.

## Images

| File | Source | Used on |
|---|---|---|
| `frontend/public/brand/exam.webp` | Created for this project with OpenAI ImageGen; stored locally as WebP, no external hotlink | Home hero (`frontend/src/app/page.tsx`), login panel (`frontend/src/app/login/page.tsx`) |

This is the **only** image file in `frontend/public/`. No stock photos, no
third-party illustrations, and no hotlinked images are bundled. The asset
registry (`frontend/src/shared/assets/assetRegistry.ts`) lists only this
file. Profile avatars, if a user uploads one, are user-supplied at runtime
and are not project assets. QR codes on the features page are generated in
the browser with the `qrcode` library; the notice-reader preview shows the
user's own selected image locally and never uploads it.

## Fonts

| Font | Source | Loaded via |
|---|---|---|
| Inter (400/500/600/700) | Google Fonts | `next/font/google` in `frontend/src/app/layout.tsx` |
| Noto Sans Bengali (400/500/600/700) | Google Fonts | `next/font/google` in `frontend/src/app/layout.tsx` |

No other font families are loaded. (Earlier drafts of the docs named a
different Latin font; the code has used Inter — docs corrected to match.)

## Icons

All UI icons are from **Lucide React** (`lucide-react` in
`frontend/package.json`). No icon fonts or copied icon sets are used.

## Libraries that render visuals

- `qrcode` — renders zero-PII QR pass / certificate codes in the browser.
- Charts are hand-built SVG/React components in
  `frontend/src/components/AnalyticsCharts.tsx`; no chart library is used.

## Policy source document

The scribe policy rules are configured from the official Bangladesh Policy
on Scribe Services for Public and Class Examinations (2025), linked from
the README and footer. The PDF itself is not bundled in this repository.
