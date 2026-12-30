# Trace4Light — Agent & Project Rules

Trace4Light is a multi-user analytics web application where developers sign up and track visits to their own Vercel websites.

## Tech Stack
- **Framework**: Next.js (App Router)
- **Language**: JavaScript and JSX only (no TypeScript, no `.ts`/`.tsx` files)
- **Styling**: Tailwind CSS
- **Package Manager**: `npm` (keep dependency versions pinned in `package.json`)
- **Future Backend & Hosting**: Supabase (database + auth), deployed on Vercel

## Security & Architecture Rules
1. **Multi-user isolation**: Each user sees only their own sites and analytics data, enforced by Supabase row-level security (RLS).
2. **Client tracking script**: A framework-independent script (`public/t4l.js`) sends tracking events to `POST /api/collect`.
3. **Secret protection**: Secret keys (service role keys, signing secrets, admin tokens) must never reach the browser or client bundles.
4. **Server validation**: Validate and sanitize all incoming data on the server before storing or processing.
5. **Pre-launch auth requirements**:
   - Sign-up and sign-in support email + password, GitHub OAuth, and Google OAuth, with no emails sent.
   - `"Forgot password"` (the only planned auth email flow) will be built later as its own step and is required before launch.
   - `"Confirm email"` is turned off in Supabase for development and must be reviewed before launch.

## Privacy & Analytics Rules
1. **Visitor identity**: Use a random first-party visitor ID. No browser fingerprinting, and no raw IP address storage.
2. **Sessions**: A session ends after 30 minutes of inactivity.
3. **Time on page**: Count active time on page only while the browser tab is visible.

## Design & UI Rules
Follow `docs/design.md` for all UI work:
- Warm, quiet, light theme only (Cream `#F7F2E8`, Paper `#FFFCF6`, Sand `#E6DDCC` for decorative dividers only, Ink `#26221C`, Stone `#6E665A` for secondary text and input borders, Terracotta `#B4532F`, Deep terracotta `#A84C2A`, Sage `#4F6B4A`).
- Typography: `Newsreader` for headings, `Instrument Sans` for all other text (sizes `14`, `16`, `20`, `28`, `44`px; `16`px body).
- Spacing scale: `4`, `8`, `12`, `16`, `24`, `32`, `48`, `80`px.
- Radii & shadows: `8px` on controls, `14px` on panels; shadows only on floating elements (drawers, dialogs, popovers).
- Brand assets in `public/brand/` must be preserved; use the ink mark (`trace4light-transparent-ink.svg`) on light backgrounds beside the `"Trace4Light"` wordmark.
- Interactions & accessibility: buttons darken on hover and scale to `98%` on press while preserving width during loading; drawers/dialogs animate around `200ms`, close on `Esc`, and return focus to the trigger; every data view must have loading, empty, and error states; phone-first layout, visible keyboard focus, `44px` touch targets where possible, and `prefers-reduced-motion` support. Label sample data clearly and never include fake testimonials.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
