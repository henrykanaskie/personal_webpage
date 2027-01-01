# How to update this site

Everything a visitor reads is in a few files. After a change, run the two checks
at the end. Pushing to `main` publishes the site, so push to a branch first and
look at the preview.

You need Node 22.18 or newer, and once: `npm ci` and
`npx playwright install chromium`.

## A job, a date, a degree, or the sentence about you

Edit `lib/profile.ts`. The CS page, the resume page, search results and the data
for Google read from it.

- A job ends: replace `current: true` with `end: "Sep 2026"`. Exactly one role
  has to be `current`, so add the new one in the same change. Dates can't be in
  the future: make the change in the month it happens.
- A new job: add an entry at the top of `ROLES` with a new `id`. Then add a line
  with the same `id` to `LOOKS` in `app/cs/content.ts`: `industry`, and
  `svgDrawing`, a name from `lib/drawingPaths.ts`. Leave out `svgRotate`,
  `svgOffset` and `svgSize` at first, then adjust by eye: degrees, then pixels
  (`y` down, `x` in toward the middle of the card), then its size. Without a
  line it gets a plain chip. "More Info" shows once the job has both a `start`
  and a `location`. The title needs chrome too, so a word that is in no other
  title, even "Engineer", means step 4 below (15 minutes). `work` is how "Now" in the About facts puts it.
- Either way, reread the sentences: the ended job's `story` and `bullets` (past
  tense now), `HEADLINE` and `ROLE_LINE` in the same file, `ABOUT` in
  `app/cs/content.ts`, and the descriptions in `app/layout.tsx` and
  `app/resume/page.tsx`. The four facts beside your portrait follow by themselves.

## About

`ABOUT` in `app/cs/content.ts`. The photography page's About is in
`app/photography/about/AboutClient.tsx`.

## A project

Edit `PROJECTS` in `lib/projects.ts`. The order there is the order on the page:
the first six are always visible, the rest are behind "Show more projects", and
the first three are also on the resume page.

A new one needs:

1. An entry, copied from a neighbour. Leave out `repo` if the code is private.
   Describe the picture in `pictureAlt`, in a full sentence.
2. A picture, 1600 by 900, as `public/projects/<name>.webp`. To make one:
   `node -e 'require("sharp")("in.png").resize(1600, 900).webp().toFile("public/projects/NAME.webp")'`
3. A drawing of its own; the tests refuse two cards with the same one. Either:
   - use a spare: `sat`, `rocket` and `cpu` are on no project yet, though they
     appear elsewhere on the CS page;
   - draw one: add a scene to `svgs/draw/plates.py` and its name to `PLATES`,
     then run `python svgs/draw/plates.py <name>` (`plate.py` lists the packages);
   - or trace an image: `python svgs/trace.py <name> <image>`.

   After drawing or tracing, run `python svgs/convert.py <name>` and add the name
   to `lib/drawingPaths.ts`. `svgs/specs/STYLE.md` has the details.
4. Its title in chrome. Skip this if `npm test` passes: every word is already there.
   `python scripts/liquid-titles/render.py Unbounded-ExtraBold.ttf Unbounded-Bold.ttf cards`.
   The top of that file says where the fonts and packages come from. It redraws
   every word, about 15 minutes. If a test then says the sheet's height changed,
   copy the new one from `scripts/liquid-titles/sizes.json` to `cards-light.webp` in
   `app/globals.css`. Until this is done the title shows in a plain metal style
   and `npm test` fails.

## The resume PDF

Replace `public/Kanaskie_Henry_Resume.pdf` and keep the name. Then set
`RESUME_PDF_FROM` in `lib/site.ts` to `""`. The Resume buttons beside Email,
LinkedIn and GitHub then open the PDF in a pop-up; until then they lead to the
resume page, as the one in the top bar always does.

## A photo

1. Put the JPEG in the chapter's folder in `public/photography/`.
2. Run `npm run optimize-photos`.
3. Describe it in `app/photography/captions.json`, like
   `"astro/FILE.jpg": { "alt": "The Milky Way over a lake." }`. Put it
   where you want the photo within its chapter; the end means last. Add a
   `"story"` to show a few words in the enlarged photo's info panel.

## Checks

```
npm run typecheck && npm test
npm run build && npm run test:browser
```

The tests fail if a job is both current and over, if a link or a picture is
missing, or if a title has no chrome. They say what to fix.
The build redraws `public/resume-page-*.webp` and `lib/resumePages.json` when the
PDF changes; commit those too. To look at the site yourself, run `npm run start` after each build.
