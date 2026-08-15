# Contact Section Redesign — Kinetic Amber Glass

Rebuild the Contact section of the portfolio to match the selected direction: a single large glass panel split into an editorial left column and a minimal underline form on the right.

## What changes

- One rounded glass container (very large radius, soft border, backdrop blur) with two amber radial glows bleeding in from the top-left and bottom-right corners.
- Left column:
  - Small pill badge "Get In Touch" in amber.
  - Oversized headline "Let's build something great." with "something" in an amber gradient.
  - Short supporting line of copy.
  - "Email Me Directly" label above the live email address (pulled from the CMS) as a large mailto link with an arrow that slides on hover.
- Right column:
  - Name and Email side by side, Message below — all minimal underline fields (no boxed inputs), with uppercase micro-labels that turn amber on focus and the underline warming to amber.
  - Amber "Send Message" button with a light sweep on hover and a press-in effect, keeping the existing "Sending…" state.
- Mobile: the two columns stack, the divider moves to a bottom border, padding and headline size scale down, and the email address wraps without overflowing.

## What stays the same

- Existing send-message behaviour: validation, the backend email function call, success/error toasts, and disabled state while sending.
- Only the email is shown publicly; phone and address stay admin-only.
- Section id `#contact` so nav links keep working.

## Technical notes

- Edit `src/components/ContactSection.tsx` only; keep `usePersonalInfo`, the submit handler, and toast logic untouched.
- Use existing semantic tokens (`primary`, `background`, `foreground`, `muted-foreground`, `border`) rather than hardcoded amber/neutral classes, since the theme's primary already is the amber accent.
- Replace the shadcn `Input`/`Textarea` box styling with underline variants via className overrides; keep the components themselves.
- Animate entrance and hover with the framer-motion already in the file.
- After building, capture a screenshot of the section at desktop and mobile widths and share it.
