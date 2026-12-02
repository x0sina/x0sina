# x0sina portfolio

The React portfolio and GitHub profile share a graphite, cream, and mint identity, presented as a terminal session you scroll through. The profile entry point is `README.md`; the website entry point is `src/main.tsx`.

## How the site works

- **Scroll engine** (`src/lib/scroll.ts`): one passive scroll listener and one `requestAnimationFrame` per frame measure every tracked element and write a 0→1 progress into CSS custom properties (`--hp`, `--rp`, `--q`, `--cover`, `--cp`, `--wp`). Motion is CSS math on those variables, so scrolling never re-renders React.
- **Scroll-typed prompts** (`ScrollPrompt` in `src/components/Typed.tsx`): each section's command is typed as it scrolls into view and erased if you scroll back. Once complete it stays, like shell history, and sets `data-ran` on the nearest `[data-session]`, which reveals that block's `.out` output.
- **Character renderer** (`src/lib/chargrid.ts`): a canvas character framebuffer used by the hero globe, the panel topology, the screenshot's ASCII-to-pixels reveal, and the ray-marched `>>|` mark in the About section. Loops only run while on screen and the tab is visible.
- **Shell** (`src/components/Shell.tsx`): a working command line (help, ls, man, open, cd, theme, copy, neofetch…) with tab completion and history. It is embedded in the contact section and opens as a palette with ⌘K / Ctrl+K, `/`, or the title-bar button.
- **Chrome** (`src/components/Chrome.tsx`): title bar with the live working directory, tmux-style status bar for navigation, the grid-snapping cell cursor (fine pointers only), and the `man` page dialog.
- **Theme**: follows the visitor's system preference until they choose one, which is stored locally. The switch uses the View Transitions API where available.

## Develop and build

Requires Node.js 22.12 or later.

```sh
npm ci
npm run dev
npm run build
```

The production build is a static site in `dist/`. It can be hosted on any static hosting provider. Vite's default root path is `/`; if deploying to GitHub Pages under a repository subpath, configure `base` accordingly.

## Edit content

- `src/data.ts`: project descriptions, features, technology tags, and destination links.
- `src/data.ts`: also holds the toolkit list and the three design principles (rendered as a git diff).
- `src/components/Sections.tsx`: biography, hero copy, and page structure.
- `src/styles.css`: theme tokens, responsive layout, scroll-driven styles, and motion preferences.
- `public/assets/profile-banner.svg`: the GitHub profile banner.

Update the website and profile together when changing shared personal content. Project features are an editorial snapshot of the linked documentation, not a live API feed. There are no invented personal role claims, activity statistics, customer claims, or availability claims.

The light/dark theme preference is stored locally in the visitor's browser. The contact section links directly to Telegram and provides a clipboard action for the public handle. The site has no analytics, contact form, server, or credentials.

The published Sites version is owner-private by default. The existing `x0sina.com` links are retained from the original profile; its hosting and DNS are not changed by this redesign. Making the portfolio public or attaching that domain is a separate hosting decision.

## Verification

`npm run build` includes a strict TypeScript check before the production build. Review desktop and mobile layouts, light/dark themes, the sticky project stack and approach diff (desktop only, at least 1000×700), `man` dialogs (Escape and `q` dismissal, focus restoration), the shell palette, clipboard feedback, and reduced-motion settings when changing interactions. With reduced motion, prompts print instantly, sticky scrubbing is replaced by normal flow, and canvases render a single still frame.

Content and asset provenance is recorded in `CONTENT_SOURCES.md`. Component licensing is recorded in `THIRD_PARTY_NOTICES.md`.
