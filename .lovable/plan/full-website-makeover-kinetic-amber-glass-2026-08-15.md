# Full Website Makeover — Kinetic Amber Glass

Apply the design direction you picked for Contact ("Kinetic Amber Glass") across the whole portfolio, so every section shares one modern, editorial dark-glass language instead of the current uniform stacked cards.

## Design language (locked across all sections)

- Near-black background with two soft amber radial glows per major surface.
- Large-radius glass panels (heavy blur, hairline light border), no heavy boxes.
- Uppercase amber pill badges as section eyebrows, oversized tight-tracking display headings with one word in an amber gradient.
- Amber primary accents, arrow/hover micro-interactions, press-in buttons.
- Underline-style form fields instead of boxed inputs.

## Section-by-section

- **Profile sidebar** — glass panel with glow, larger avatar treatment, refined role/location rows, cleaner social row and CV button.
- **Navbar** — slimmer floating pill with amber active indicator and blur.
- **About** — eyebrow badge + large headline, bio as editorial two-column text on desktop.
- **Services** — asymmetric glass tiles with amber icon chips and hover lift, instead of equal grey cards.
- **Skills** — grouped by category with amber-tinted chips and subtle hover glow.
- **Experience / Education timeline** — keep the current mobile-safe wrapping, restyle the rail and dots in amber with glass cards.
- **Projects** — larger feature card for the first project, smaller cards after, amber tech-stack chips, hover reveal for links; keep the load-more logic.
- **Contact** — the selected split panel: editorial left column with the mailto email, underline form on the right.
- **Footer + floating contact button** — matched to the new accent and spacing.
- **Resources page** — same panel/typography treatment so it doesn't look off-brand.

## Behaviour that does not change

CMS data loading, admin pages, contact form submit and validation, load-more, routing, and the email-only public contact info all stay exactly as they are.

## Responsiveness

Every section rechecked at mobile, tablet and desktop widths: stacked columns, scaled headings, no overflow on long text or emails.

## Screenshots

After building, I capture each section at desktop and mobile widths and post them in chat for review.

## Technical notes

- Add the new tokens (glow, glass surface, gradient text) to `index.css` / `tailwind.config.ts`; components use semantic tokens only, no hardcoded colors.
- Files touched: `ProfileCard`, `Navbar`, `AboutSection`, `ServicesSection`, `SkillsSection`, `ExperienceSection`, `ProjectsSection`, `ContactSection`, `Footer`, `FloatingContactButton`, `MainContent`, `pages/Resources.tsx`.
- Framer Motion already in use for entrance/hover animation; keep animation subtle and reduced-motion friendly.
- Screenshots captured with a headless browser against the local preview.
