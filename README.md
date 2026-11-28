# Portfolio (v4)

Next.js 15 + Motion, with a built-in, write-on-the-page CMS.

## Run

```bash
npm install
npm run dev
```

Opens on http://localhost:3300.

## Editing (the CMS)

Run the site locally and press **Edit page** at the bottom of the screen. Every piece of text becomes writable right where it sits, and a formatting toolbar sits pinned 16px above the bottom of the window.

- **Type anywhere.** Changes save automatically to `src/content/content.json` (the toolbar shows Saving… / Saved).
- **Format** selected text: font, size, bold, italic, underline, colour (swatches or a custom hex), alignment, bullets and links.
- **Case studies:**
  - Enter starts a new paragraph, and Backspace at the start of one joins it to the paragraph above.
  - The ⋮⋮ handle beside a block turns it into a heading, paragraph or note, moves it, or deletes it.
  - The row at the end adds paragraphs, headings, images/videos and notes.
- **Images and videos:** hover one and press **Replace**, or use the image button in the toolbar to add one under the paragraph you're in. Files are copied into `public/media/`.
- **Notes to self** (yellow "To fill in" boxes) only show while editing locally. They're stripped from the published site and never sent to visitors.

Editing only works under `npm run dev`. The published site is read-only and has no editor in it. To publish your edits, commit `src/content/content.json` and any new files in `public/media/`.

Undo (Cmd+Z) works inside a field. Deleted blocks come back through git: `git diff src/content/content.json` shows everything you've changed.

## Where things live

| What | File |
| --- | --- |
| All words, links, images, project order | `src/content/content.json` |
| Content shape | `src/content/types.ts` |
| Pages | `src/views/*View.tsx` (routes in `src/app`) |
| Editor | `src/cms/` (store, editable fields, toolbar, sanitiser) |
| Save / upload endpoints (dev only) | `src/app/api/cms/` |
| Styles (light + dark) | `src/app/globals.css` |

## Media

Turva, Ease and the shots still load from the old Framer site's CDN (`framerusercontent.com`). Replace them through the editor, or move them into `public/media/`, before the Framer site goes away.
