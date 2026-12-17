# What changed

After unzipping: `npm install`, then `npm run dev`. No database migration is needed (schema unchanged).
Put your logo at `public/brand/logo-mark.png` if it is not there already (it was not in the zip).

- Draft problem: the bundled database has had its projects, clients and founders published. Admin -> Projects / Clients now has tick-boxes, "Publish", "Unpublish" and "Publish all drafts". New admin pages: Our story, Subsidiaries, People, Locations, News. The dashboard lists what is still waiting to be published. All public "Awaiting verification" / "Image pending" labels are gone.
- Navbar: one 64px bar, every control 40px, hides on scroll down and returns on scroll up, current page highlighted, sliding underline, animated mobile menu.
- Theme: light / dark only (light by default).
- Scroll reveal on all pages, "Our story" timeline on Home and About, count-up numbers, sector list, client marquee, CTA banner.
- Hero: free CC0 city-block 3D model (Kenney), see public/models/LICENSE.txt. Muted colour palette.
- Admin clients: icon upload (monogram fallback), icons in the list, on Home and on the Clients page.
- Image uploads: server-action body limit raised to 20 MB in next.config.mjs.

## Round 2

**Database:** `Project.country` (KW | SA | OTHER) and `Milestone.imagePath` were added. If you use your own database run `npx prisma db push && npx prisma generate`. The bundled `prisma/dev.db` already has them.

**Admin account:** `npm run admin:create -- you@example.com "Your Name" "Password1xx"` (min 10 chars, upper, lower, digit), then sign in at `/admin`.

**Where files go (all through Admin, nothing to copy by hand except the logo and 3D model):**
- Nav logo: `public/brand/logo-mark.png`
- 3D building: `public/models/*.glb` (GLB / glTF binary), layout in `src/components/cityLayout.ts`
- Project photos: Admin > Projects > edit > Cover image
- Featured projects: Admin > Projects > tick "Featured"
- Client logos: Admin > Clients > edit > Icon
- Timeline pictures: Admin > Our story > edit > Image (SVG or transparent PNG works)

**UI:** auto-scrolling logo-only clients with hover; Projects dropdown (Kuwait / KSA); stat card hover fill + text colour change; diagonal-wipe buttons that enlarge; "What we build" after "Our story"; alternating timeline pictures; red CTA section with white card; preloader + route progress bar; project card hover overlay with short description.

## Round 3: motion, hover and 3D

**Database:** `Project.modelPath` was added. With your own database run `npx prisma db push && npx prisma generate`.

**Page transitions:** a red curtain slides over the page when you click an internal link and lifts on the new page, which fades up (`PageTransition.tsx`, `template.tsx`). Skipped for same-page links, new tabs, admin and reduced-motion users.

**Scroll animation:** every block now animates in when it enters and again when you scroll back to it (from above or below). Items that arrive together are staggered automatically. Project images unveil like a curtain.

**Exit animations:** mobile menu, dropdown, back-to-top button, form messages (animated tick / alert) and the gallery lightbox all animate out as well as in.

**Hover:** project cards (red line, arrow badge, text slide), cards and rows (red edge draws in), footer and "view all" links (underline draws), logo, nav controls, people cards, timeline (year, dot and picture), gallery thumbnails, inputs (focus ring, label colour).

**Theme switch:** the new theme spreads out from the toggle as a circle (browsers with View Transitions).

**3D:**
- Home hero: drag to rotate (mouse or touch, with inertia), drag up/down to tilt, double-click resets, buildings lift when hovered. Scroll still drives the rotation. A "Drag to rotate" hint disappears after the first drag. Vertical swipes still scroll the page on phones.
- Project pages: Admin > Projects > edit > "3D model (optional)" accepts a `.glb` (max 18 MB). The project page then shows a rotatable viewer (drag, auto-rotate on/off, reset).

**Other:** project page gallery lightbox (keyboard + arrows), scroll progress line, back-to-top button, animated 404 and error pages, placeholder logo at `public/brand/logo-mark.png` (replace it with yours), fixed Arabic button wipe direction.

## Round 4
- Hydration warning fixed (scroll-reveal attributes are added by the browser before React finishes: marked with `suppressHydrationWarning`).
- Form `encType` console warning removed (React sets it for function actions).
- Logo: `public/brand/logo-mark.png` (light theme) and optional `public/brand/logo-mark-dark.png` (white-border version, dark theme). Without the dark file the normal logo is used. The placeholder files are examples: replace both with your real ones.
- Nav logo has a light sweep (left to right; right to left in Arabic) on load, every few seconds and on hover, clipped to the logo's shape.
- Buttons: softer, slower corner-to-corner colour fade (feathered edge, text colour changes as it passes). Button arrows glide right and fade out while hovered. "Explore Projects" now has a capital P.
- Image upload errors now name the file and the real reason; slightly damaged JPEGs are accepted.

## Round 5

**Root cause of "no animation / instant hovers / static building":** the site obeyed the OS "reduce motion" setting (Windows → Animation effects off) and switched reveals, marquee, 3D hero, preloader and transitions off. This is now opt-in only: set `NEXT_PUBLIC_RESPECT_REDUCED_MOTION="true"` in `.env` to bring it back (default `false`).

1. **Logo** – change it in `src/lib/brand.ts` (files `public/brand/logo-mark.png` for light theme and `public/brand/logo-mark-dark.png` for dark). If the light file is missing a monogram "A" shows. The zip no longer ships placeholder logos, so your own files are never overwritten.
2. **Explore Projects button** – on hover the arrow fades out while sliding right and the label glides to the centre; on leave it returns slowly.
3. **Enter/leave animations** – reveal system works on every section again (replays on re-entry), plus page curtain transitions.
4. **Tilt removed** from logo tiles, timeline images, gallery and 404.
5. **Featured project card** – black overlay fades down, text fades in, red line and arrow fade; all reverse on un-hover.
6. **Group companies** – each company links to `/subsidiaries#slug`; the page scrolls smoothly to it and highlights it (`HashFocus.tsx`).
7. **Clients strip** – slower (100s/110s); top row right→left, bottom row left→right.
8. **"View projects" button** – gradual fill and gradual text colour change.
9. **Footer address** – hover animation removed.
10. **All hovers** ease in and out (default transitions in `@layer base`).
11. **Hero 3D** – procedural realistic tower with lit windows, podium, neighbours and trees; builds up on load, glows on hover, drag to rotate. To use your own model drop `public/models/hero-building.glb`.

## Word documents: export and import admin entries

**New package:** `jszip` (run `npm install`; the Docker rebuild does this). No database change.

- Every entry (projects, categories, divisions, clients, vacancies, subsidiaries, subsidiary groups, people, our story, key figures, certifications, locations, news) can be downloaded as its own Word document with all its fields and pictures. Users are not included.
- Edit page: "Word document" box at the bottom with "Download as Word" and "Import edited Word document". List pages: "Word documents: download and import" (all entries as a .zip, a blank document for a new entry, import several documents at once). Divisions & categories: a "Word" link on each row.
- In Word: change the text in the boxes; delete a picture and insert a new one in the same box to replace it; insert, delete or move gallery pictures (their order in the document becomes the order on the site).
- Importing runs the normal save, so data-entry imports become approval requests. An import is refused if the entry changed in the admin after the download, unless "Import even if the entry changed since the download" is ticked.
- Server-action body limit raised to 60 MB so documents with many pictures can be imported.
