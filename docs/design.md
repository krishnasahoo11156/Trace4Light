# Trace4Light design

Multi-user analytics for developers' Vercel projects. Each user sees only their own sites and data.

## Look
Warm, quiet, light theme only. The one memorable element is "the trail": a visitor's pages drawn as joined dots, larger for longer stops.

## Colors
- Cream #F7F2E8: page
- Paper #FFFCF6: panels, button text
- Sand #E6DDCC: decorative dividers
- Ink #26221C: text
- Stone #6E665A: secondary text, input borders
- Terracotta #B4532F: logo, large accents, button fill
- Deep terracotta #A84C2A: links and small text on cream
- Sage #4F6B4A: live status

## Type and shape
- Headings: Newsreader. Everything else: Instrument Sans.
- Sizes 14, 16, 20, 28, 44; body 16px.
- Spacing 4, 8, 12, 16, 24, 32, 48, 80px.
- Corners: 8px controls, 14px panels. Shadows only on floating things.

## Logo
Files are in public/brand/. Use the ink mark on light backgrounds beside the "Trace4Light" wordmark.

## Pages
Home, Sign up / Sign in, Overview, Visitors (with side drawer), Sites, Settings, Privacy.

## Interaction and quality
- Buttons darken on hover and scale to 98% on press; loading keeps width.
- Drawer and dialogs: about 200ms, Esc closes, focus returns.
- Every data view has loading, empty and error states.
- Phone first, visible keyboard focus, 44px touch targets where possible.
- Respect reduced motion. Label sample data. No fake testimonials.
