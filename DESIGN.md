---
name: foxibu
description: A desktop of windows over the 3D campus wallpaper; inside the windows everything is neutral so the work carries the color.
colors:
  night-ground: "#0a0a0a"
  night-tile: "#111111"
  night-surface: "#1a1a1a"
  night-rule: "#262626"
  night-ink: "#ededed"
  night-ink-secondary: "#b8b8b8"
  night-ink-muted: "#a0a0a0"
  night-ink-max: "#ffffff"
  night-polaroid: "#1c1c1c"
  night-tape: "rgba(214, 204, 172, 0.30)"
  paper-ground: "#ffffff"
  paper-tile: "#fafafa"
  paper-surface: "#f5f5f5"
  paper-rule: "#ebebeb"
  sumi-ink: "#171717"
  sumi-ink-secondary: "#3f3f3f"
  sumi-ink-muted: "#595959"
  sumi-ink-max: "#000000"
  paper-tape: "rgba(226, 216, 186, 0.78)"
  bar-light: "#f1eeec"
  bar-dark: "#1f1d1e"
  code-slate: "#1e293b"
  admin-danger: "#ef4444"
typography:
  display:
    fontFamily: "IBM Plex Sans KR, system-ui, sans-serif"
    fontSize: "2.5rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  display-wide:
    fontFamily: "IBM Plex Sans KR, system-ui, sans-serif"
    fontSize: "3.25rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "IBM Plex Sans KR, system-ui, sans-serif"
    fontSize: "2rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  title:
    fontFamily: "IBM Plex Sans KR, system-ui, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 600
    lineHeight: 1.375
    letterSpacing: "-0.025em"
  body:
    fontFamily: "IBM Plex Sans KR, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.625
  body-lead:
    fontFamily: "IBM Plex Sans KR, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.625
  body-small:
    fontFamily: "IBM Plex Sans KR, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.625
  caption:
    fontFamily: "IBM Plex Sans KR, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.33
  code:
    fontFamily: "JetBrains Mono, Fira Code, monospace"
    fontSize: "0.85rem"
    fontWeight: 400
    lineHeight: 1.7
rounded:
  sm: "2px"
  md: "6px"
  lg: "8px"
  xl: "12px"
  2xl: "16px"
  full: "9999px"
spacing:
  gap-tight: "12px"
  gap: "16px"
  tile-pad: "24px"
  tile-pad-lead: "32px"
  tile-pad-lead-lg: "40px"
  gutter: "16px"
  gutter-md: "32px"
components:
  tile:
    backgroundColor: "{colors.night-tile}"
    textColor: "{colors.night-ink}"
    rounded: "{rounded.2xl}"
    padding: "24px"
  tile-lead:
    backgroundColor: "{colors.night-surface}"
    textColor: "{colors.night-ink}"
    rounded: "{rounded.2xl}"
    padding: "32px"
  tile-lead-light:
    backgroundColor: "{colors.sumi-ink}"
    textColor: "{colors.paper-ground}"
    rounded: "{rounded.2xl}"
    padding: "32px"
  pill-primary:
    backgroundColor: "{colors.night-ink}"
    textColor: "{colors.night-ground}"
    rounded: "{rounded.full}"
    padding: "0 16px"
    height: "40px"
  pill-outline:
    backgroundColor: "transparent"
    textColor: "{colors.night-ink}"
    rounded: "{rounded.full}"
    padding: "0 16px"
    height: "40px"
  button-primary:
    backgroundColor: "{colors.night-ink}"
    textColor: "{colors.night-ground}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
  button-primary-hover:
    backgroundColor: "{colors.night-ink-max}"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.night-ink}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
  button-secondary-hover:
    backgroundColor: "{colors.night-surface}"
  chip-tag:
    backgroundColor: "rgba(237, 237, 237, 0.10)"
    textColor: "{colors.night-ink-secondary}"
    rounded: "{rounded.full}"
    padding: "4px 10px"
    height: "26px"
  chip-filter-active:
    backgroundColor: "{colors.night-ink}"
    textColor: "{colors.night-ground}"
    rounded: "{rounded.full}"
    padding: "0 14px"
    height: "32px"
  input-search:
    backgroundColor: "{colors.night-ground}"
    textColor: "{colors.night-ink}"
    rounded: "{rounded.md}"
    padding: "6px 36px 6px 12px"
  nav-bar:
    backgroundColor: "{colors.paper-ground}"
    textColor: "{colors.sumi-ink-secondary}"
    height: "48px"
  win-bar:
    backgroundColor: "{colors.bar-light}"
    textColor: "{colors.sumi-ink}"
    height: "46px"
---

# Design System: foxibu

## Overview

**Creative North Star: "The Quiet Evidence Board"**

A board of evidence set out in a quiet vitrine, labeled like a lab notebook. Each tile holds one checkable result: a project with its outcome and role, a named award, a looping competition clip. The interface itself is a neutral case of graded grays so the work (video, architecture figures, numbers) is the only thing with color or motion. Dates, years, and small labels are set in a monospace face, the way a notebook records when something was tried.

Density is low and calm. Every page sits in a window on the same campus wallpaper: the home page is a desktop of windows, and each other page is one window with a title bar. Light is the default because the home windows are white; dark is the same system inverted, kept only for visitors who choose it with the switch. Everything is flat and bordered rather than lifted. The one deliberate exception is the gallery, which keeps warm paper, masking tape, and tilted polaroids because it is a personal scrapbook, not part of the pitch. Entering the gallery fades the whole page (header included) to a kraft-paper ground in both themes over 0.6s, and leaving fades back; without its own ground the polaroids sank into black (dark) or white (light).

Components are calm and precise: thin rules, no shadows at rest, hover darkens a border or a word instead of moving anything.

**Key Characteristics:**
- Achromatic gray ramp (Vercel-style steps); the accent is the ink color itself.
- Light by default; dark only when the visitor chooses it.
- One window per page over `bg-snow.webp`, with a title bar (`.win-bar`).
- Rounded bordered tiles (16px) on a 2-column / 4-column bento grid.
- IBM Plex Sans KR at two weights; IBM Plex Mono for years, dates, and labels.
- Color and motion come only from the work: muted looping clips, figures, photos.
- Gallery is the single warm, tactile exception.

## Colors

A strictly achromatic ramp in two mirrored sets (paper/sumi for the default light theme, night for dark); the only hues on the site belong to content, the gallery's tape, and the code-block slate.

### Primary
- **Night Ink / Sumi Ink** (`night-ink`, `sumi-ink`): body text, headings, and also the accent. Active nav links, primary pills, filter selection, blockquote and callout rules all use the ink color, so emphasis comes from weight, an arrow (↗, →), or inversion, never from a hue. Hover goes one step further to pure white (`night-ink-max`) or pure black (`sumi-ink-max`).

### Neutral
- **Night Ground / Paper Ground** (`night-ground`, `paper-ground`): the page background.
- **Night Tile / Paper Tile** (`night-tile`, `paper-tile`): the default tile face, one step off the ground.
- **Night Surface / Paper Surface** (`night-surface`, `paper-surface`): wells inside tiles, tag backgrounds, prose code containers, the dark-theme lead tile.
- **Night Rule / Paper Rule** (`night-rule`, `paper-rule`): every 1px border and divider.
- **Secondary Ink** (`night-ink-secondary`, `sumi-ink-secondary`): supporting lines, roles, nav links at rest.
- **Muted Ink** (`night-ink-muted`, `sumi-ink-muted`): mono labels, years, captions. The light value (#595959) clears 6.5:1 on the tile face, so small labels stay readable.
- **Title Bar** (`bar-light`, `bar-dark`): the window title bar, the same warm gray as the home windows (`--color-bar`; the gallery uses its own paper tone).

### Exceptions
- **Polaroid and Tape** (`paper-tape`, `night-tape`, `night-polaroid`): warm masking-tape and photo-border tones, used only in the gallery.
- **Code Slate** (`code-slate`): background of highlighted code blocks in both themes, because the syntax theme (Material Palenight) is a dark palette whose token colors need a dark ground.
- **Admin Danger** (`admin-danger`): destructive buttons in the admin only.

### Named Rules
**The Ink Is the Accent Rule.** There is no brand hue. Links, selection, and focus rings use the ink color; to bring back a hue, change only the three `--color-accent*` variables.

**The Content Owns Color Rule.** Hue on a page should come from a video, figure, or photo. If a new element needs color to be understood, redesign the element.

**The Alpha-as-Token Rule.** Translucent colors are defined as their own variables (`--color-bg-translucent`, `--color-text-soft`, `--color-accent-soft`); Tailwind opacity modifiers do not work on `var()` color tokens, and dividers that need translucency use `bg-current` + `opacity`.

## Typography

**Display Font:** IBM Plex Sans KR (with system-ui, sans-serif)
**Body Font:** IBM Plex Sans KR (with system-ui, sans-serif)
**Label/Mono Font:** IBM Plex Mono (with ui-monospace, monospace); JetBrains Mono for code

**Character:** One humanist sans for both Korean and Latin keeps the voice plain and factual. The mono face appears only on years, dates, tile labels, and code, as a notebook-like timestamp layer.

### Hierarchy
- **Display / Display Wide** (600, 2.5rem; 3.25rem at ≥1024px, 1.25): reserved for a page's own name (the home page sets its sizes in `desktop.module.css`).
- **Headline** (600, 2rem, 1.25, tight tracking): page titles (`.page-title`) and the lead project name.
- **Title** (600, 1.375rem wide tiles / 1.125rem narrow tiles, 1.375): project tile names; blog list titles at 1.125rem.
- **Body** (400, 1rem, 1.625): prose and detail text; project summaries capped at 68ch.
- **Body Lead** (400, 15px, 1.625): the admin-set headline under the profile name; the 15px wordmark in the header.
- **Body Small** (400, 0.875rem, 1.625): tile supporting lines, the skills line, meta.
- **Caption** (400, 13px, 1.5): roles, record counts ("수상 7 · 활동 7"), "view all →" links.
- **Label** (400, 0.75rem mono, muted): years, "latest", "more", "record" tile labels, figure captions.

### Named Rules
**The Two Weights Rule.** Only 400 and 600 of IBM Plex Sans KR are loaded (each Korean weight costs 200–580KB of glyph slices). `font-medium` is remapped to 600; `font-bold` and the 800 prose headings render as 600. Hierarchy must come from size, tracking, and ink step, never from a third weight. Plex Mono loads 400 and 500.

**The Keep-All Rule.** Korean wraps at word boundaries (`word-break: keep-all`, `overflow-wrap: break-word`). Separators (`·`) and label+value pairs are bound with non-breaking spaces so they never start a line.

## Layout

The home page is a desktop (`components/home/DesktopHome.tsx`, copy in `lib/desktop.ts`). Left: a profile card and a grid of icons (certificates, then every project without its own window). Right: a stack of windows where only the front one is open; the ones behind show a title bar with name and result. The window count stays fixed because every icon opens in the same slot. A front window can hold the real site in an iframe, loaded only when it comes to the front. Windows are white with near-black text in both themes, since they sit on a picture; body text is 17–18px and nothing is written directly on the wallpaper. Below 861px it becomes one column: profile, work, icons, slot, with pictures and a button instead of iframes. Projects added in the admin but missing from `lib/desktop.ts` get an icon made from their registered text. `/resume` is a one-page resume that prints to a single A4 sheet. Both pages carry their own menu, so the shared header and footer are hidden (`.bare-page`).

Content pages are wrapped in `.site-shell`, which paints the wallpaper and turns `main` into a window: max-width 72rem (`max-w-6xl`; posts 52rem), 12px corners, 10px from the screen edge (24px from 768px), a `.win-bar` title bar at the top. These pages use a 17.5px root size. Detail pages are a single column: breadcrumb, a header closed by a 1px rule, then figures and video at full content width, with reading text capped near 68ch. The sticky header is 48px; skip-link targets get a 4rem scroll margin.

Breakpoints are Tailwind defaults (640 / 768 / 1024 / 1280). Layout must hold at 320–360px (Galaxy) with no horizontal scroll.

## Elevation & Depth

Flat by default. Depth is tonal: ground → tile (one gray step) → surface (another step), separated by 1px rules. The sticky header is opaque so the wallpaper never shows through it. The page window has one shadow (`0 14px 40px #0a0f2055`), the same as the home windows. Other shadows appear only on things that float above the page (modal, dropdown/search menus, the theme toggle knob) and on gallery polaroids.

### Shadow Vocabulary
- **Polaroid** (`box-shadow: 0 1px 2px rgba(60,45,20,0.12), 0 10px 26px rgba(60,45,20,0.16)`): gallery photo cards only, a warm shadow for the kraft-paper ground.
- **Overlay** (Tailwind `shadow-lg` / `shadow-2xl`): modal panel and floating menus.

### Named Rules
**The Flat Tile Rule.** Tiles never carry a shadow and never lift on hover; hover changes the border to ink or the title to the max ink step.

## Shapes

Soft, consistent rounding. Tiles, figures, video frames, and the modal use 16px corners; video inside a tile uses 12px; buttons, inputs, and small controls use 6px; contact links, tags, filters, and toggles are full pills. Borders are always 1px in the rule color. The only non-orthogonal geometry is the gallery's per-photo tilt, which straightens on hover.

## Components

### Buttons
Calm and precise; color inversion carries the emphasis.
- **Shape:** gently rounded (6px).
- **Primary:** ink background, ground-colored text, 8px × 16px, 600 weight.
- **Hover / Focus:** background steps to max ink; focus shows a 2px ink ring.
- **Secondary:** transparent with a 1px rule border; hover fills with the surface gray.
- **Danger:** red, admin only.

### Contact Pills
- **Primary (email):** full pill, 40px tall, ink background with ground text; hover drops opacity to 85%.
- **Outline (GitHub, org, LinkedIn):** full pill, 1px rule border, ink text, trailing ↗; hover turns the border to ink.

### Chips
- **Tag:** full pill, 26px min height, faint ink wash (`--color-text-soft`), secondary ink text; hover to primary ink.
- **Category:** full pill with the accent-soft wash and ink text; hover adds an ink border.
- **Filter (gallery):** 32px pill; unselected has a rule border and secondary text, selected inverts to ink fill with ground text. Filters apply instantly.

### Cards / Containers (Tiles)
- **Corner Style:** 16px.
- **Background:** tile gray; inner wells use surface gray.
- **Shadow Strategy:** none (see The Flat Tile Rule).
- **Border:** 1px rule; linked tiles turn the border to ink on hover and show a 2px ink focus ring.
- **Internal Padding:** 20–24px.
- **Project card (/about):** 16:9 picture (`ProjectThumb`: screenshot, else icon; diagrams are unreadable at card size), name with mono year, the result line (600), one or two plain sentences, then role or stack. Result and role come from the registered item; the sentences and pictures come from `lib/desktop.ts`, shared with the home windows.

### Inputs / Fields
- **Style:** 1px rule border, ground background, 6px corners, 12px text, muted placeholder, an inline submit icon button on the right.
- **Focus:** border turns ink; no glow.

### Navigation
Sticky 48px bar, opaque and full width like the home menu. Wordmark "foxibu" beside the icon (inverted in dark), then the links on the left; hover to primary; the active link is 600 in ink. The language link ("English" / "한국어") and the theme switch sit at the right. Below 768px the links collapse into a menu with 44px rows.

### Prose
Headings in ink, links underlined at 40% ink with a 3px offset (solid on hover), inline code on the accent-soft wash, blockquotes and callouts with a 3px ink left rule, toggles as bordered `<details>` with a rotating ▸.

## Do's and Don'ts

### Do:
- **Do** take every color from the gray ramp tokens; let videos, figures, and photos supply hue.
- **Do** keep light as the default and test both themes, including Samsung Internet's forced dark.
- **Do** mark interactive emphasis with inversion, an arrow (↗ / →), 600 weight, or an ink border.
- **Do** set years, dates, and tile labels in IBM Plex Mono at 12px muted.
- **Do** build new tiles with the 16px corner, 1px rule border, and 24px padding.
- **Do** keep touch targets at least 40–44px for primary links and 24px for inline ones.

### Don't:
- **Don't** introduce a brand hue or colored tiles; earlier purple record tiles were deliberately removed.
- **Don't** request a third Plex Sans KR weight or rely on 700/800 to differ from 600.
- **Don't** add shadows or lift-on-hover to tiles or cards.
- **Don't** carry the gallery's paper, tape, or tilt into any other page.
- **Don't** use Tailwind opacity modifiers on token colors (`bg-accent/20`); define an alpha token instead.
- **Don't** put a default slogan or headline in the profile tile; it appears only when set in admin.
- **Don't** use a big numeral as a tile's content (the old "7 7" and "+13" tiles); name the results and keep counts as a 13px caption.
