# Aneesh Rawat — Video Editor Portfolio

A dark, editorial, scroll-driven portfolio for **Aneesh Rawat**, video editor and visual storyteller. Plain HTML, CSS and JavaScript with **no dependencies and no build step**.

**Live site:** https://aneeshewastaken.github.io/Portfolio/

```
index.html              the page (loader, hero, ticker, about, work, services, process, contact, footer, video dialog)
content/projects.json   <- YOUR PORTFOLIO LIVES HERE
assets/thumbs/          project thumbnails (vertical 9:16 posters)
assets/previews/        short hover-preview clips (optional)
assets/videos/          small video files (optional)
assets/og-image.png     social sharing preview (1200x630)
css/styles.css          design tokens and all styling (edit colours at the top)
js/main.js              behaviour (scroll motion, pinned gallery, filters, player, form)
404.html                custom "frame not found" page
api/contact.js          legacy optional email endpoint (not used by the site — see section 3)
robots.txt, sitemap.xml search-engine files
scripts/                helper tools (dev server, add-project, checks)
```

---

## 1. Preview it on your computer

1. Install [Node.js](https://nodejs.org) (version 18 or newer).
2. Open a terminal in this folder and run:

```
npm run dev
```

3. Open **http://localhost:3000**.

Do not double-click `index.html`. Browsers block loading `projects.json` that way, and the page will tell you so.

---

## 2. Update your portfolio (no redesign needed)

All work is listed in **`content/projects.json`**. The pinned horizontal gallery, filters, the video player and the project count are built from it automatically.

The site currently features three YouTube Shorts:

| Project | Category | Software | Video |
|---|---|---|---|
| Deep Dan Part 2 | Food & Wellness (`food`) | CapCut Mobile | `https://youtube.com/shorts/xUmGsNq0gTE` |
| Durga Navmi | Festive (`festive`) | DaVinci Resolve | `https://youtube.com/shorts/LpwKaljkPNI` |
| Kitchen Part 1 | Story Edits (`story`) | Premiere Pro | `https://youtube.com/shorts/-0U1f9tpvcA` |

### Easiest: the guided helper

```
npm run add-project
```

It asks for the title, category, description, software, video link, thumbnail and so on, then adds the project at the top. Preview with `npm run dev`.

### Or edit the file by hand

A project looks like this:

```json
{
  "id": "my-first-reel",
  "placeholder": false,
  "title": "Travel Reel: Manali",
  "category": "festive",
  "description": "Fast cuts, captions and beat-synced transitions.",
  "software": ["CapCut Mobile"],
  "aspect": "9:16",
  "thumbnail": "assets/thumbs/manali.jpg",
  "preview": "",
  "video": "https://www.youtube.com/shorts/XXXXXXXXXXX"
}
```

| Field | What it does |
|---|---|
| `id` | Unique name: lowercase letters, numbers, dashes. |
| `title`, `description` | Shown beside the poster and inside the player. |
| `category` | One of the ids under `categories` at the top of the file: `food`, `festive`, `story`. Rename, add or remove categories there too. Filters only appear for categories that have at least one project. |
| `software` | Optional list of badges. Use `[]` for none. |
| `aspect` | `"9:16"` (vertical, default for Shorts/Reels) or `"16:9"` (landscape). Sets the player shape. |
| `thumbnail` | Optional image path. Use a **vertical 9:16 poster** around 720x1280 for Shorts/Reels. For YouTube links a thumbnail is fetched automatically if left empty. |
| `preview` | Optional short, muted loop that plays when someone hovers the poster. Keep it under about 3 MB (5 to 8 seconds, around 640 px wide). Leave `""` for none. |
| `video` | What opens when the poster is clicked (see below). |

**To remove a project:** delete its whole `{ ... }` block (mind the commas). **To replace a thumbnail:** put the new image in `assets/thumbs/` and change the `thumbnail` path. Use a new file name so visitors do not see a cached old one. **Order:** top of the list is shown first.

**Placeholders:** starter cards with `"placeholder": true` show a "Placeholder" badge. The current three projects are real work, so all are `false`.

### What can go in `video`

- **YouTube** (best choice, including Shorts and Unlisted videos): paste the normal link. Shorts open as vertical 9:16 in the player.
- **Vimeo**: `https://vimeo.com/123456789`
- **Google Drive**: a share link with "Anyone with the link can view".
- **A video file** in `assets/videos/` (use H.264 `.mp4` for the widest support). Keep files small. Big videos are much better on YouTube or Vimeo.
- **Any other link** (Instagram, etc.): the player shows a "Watch on ..." button.

Videos are never loaded until someone clicks a poster, and hover previews load only on hover, so the page stays fast.

### Check your work

```
npm run check
```

This catches typos, missing files, wrong category names and duplicate ids.

### Publishing an update

Change `projects.json` and add your images, then commit and push to `main`. GitHub Pages publishes the new version automatically in about a minute. You can even do it from github.com in the browser: open the file, click the pencil icon, edit, and commit.

---

## 3. How the inquiry form works

The form on the site builds your message and opens **WhatsApp** (`wa.me`) in a new tab with the brief already written, so Aneesh can reply directly. It needs no backend, no API keys and works on any static host including GitHub Pages. It validates the fields first and shows an honest status line.

The email, Discord (one-click copy) and WhatsApp buttons next to the form stay available as fallbacks.

`api/contact.js` is the old optional server-side email form (Resend). The current site does **not** call it, so it can be left alone or deleted if you only host on GitHub Pages. `npm test` still checks it.

---

## 4. Where it is hosted (GitHub Pages)

The site is served by **GitHub Pages** from the `main` branch of `AneeshWasTaken/Portfolio`:

- Repository: https://github.com/AneeshWasTaken/Portfolio
- Address: https://aneeshewastaken.github.io/Portfolio/

All links and assets are relative, so it also works at a root domain later. If you move it to a custom domain, update the absolute URLs in `index.html` (`og:url`, `og:image`, `twitter:image`, `canonical`), `robots.txt` and `sitemap.xml`. The helper `npm run set-domain https://your-domain.com` fills in root domains, but not project sub-paths like `/Portfolio/`.

---

## 5. Edit text, colours and motion

- **Words** (hero, about, manifesto, services, process, contact details, footer): open `index.html` and edit the text.
- **Colours and fonts**: the variables at the top of `css/styles.css` — ink `#08080a`, bone `#f4f1ea`, lime `#c8ff3d`, display font Anton, accent serif Instrument Serif.
- **Pinned work section**: it pins and scrolls horizontally on desktop (wider than 900 px); on phones and with `prefers-reduced-motion` it becomes a normal vertical stack.
- **Software list**: the toolkit card in `index.html` lists Premiere Pro, DaVinci Resolve, After Motion Z and CapCut Mobile exactly as written.
- **Loader and entrance timing**: the inline boot script in `index.html` lifts the loader after 2.8 s if `main.js` ever fails; `js/main.js` normally finishes it in about 1 s.

---

## 6. Tests

```
npm test
```

Validates `projects.json` and runs the legacy contact-function tests with a fake email provider (nothing is really sent).

## Accessibility and performance

Semantic HTML, a skip link, visible keyboard focus, labelled form fields, a keyboard-friendly video dialog (`Esc` closes it), `prefers-reduced-motion` support (scroll motion, scrub words, loader and hover previews switch off), lazy-loaded images, videos and embeds loaded only on demand, no JavaScript libraries, fonts from Google Fonts.
