/**
 * Line illustrations for the "Our story" timeline: one per milestone, in a light-mode and a dark-mode version.
 *
 *   npx tsx scripts/milestone-art.ts preview <outDir>   → renders a contact sheet (PNG) of every drawing, nothing else
 *   npx tsx scripts/milestone-art.ts replace 1954,1961   → same, but also REPLACES the existing pictures of those years
 *   npx tsx scripts/milestone-art.ts apply              → writes the SVGs to uploads/public/milestones/<id>/ and sets
 *                                                          imagePath / imageDarkPath ONLY on milestones that have no picture yet
 *
 * Drawings are matched to milestones by year + a word from the English title, so re-running is safe.
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { PrismaClient } from "@prisma/client";

const W = 200, H = 160;
const THEMES = {
  light: { ink: "#1c1c1e", accent: "#cc0000", soft: "rgba(28,28,30,.07)" },
  dark: { ink: "#eeece7", accent: "#e83434", soft: "rgba(255,255,255,.08)" },
};

const ground = `<path class="g" d="M14 148h172"/>`;
const palm = (x: number, h = 36) =>
  `<path class="s" d="M${x} 148q-2 -${h / 2} 2 -${h}"/><path class="s" d="M${x + 2} ${148 - h}q-12 -2 -18 6M${x + 2} ${148 - h}q12 -4 18 4M${x + 2} ${148 - h}q-6 -10 -16 -10M${x + 2} ${148 - h}q8 -10 18 -8"/>`;
const flame = (x: number, y: number) => `<path class="af" d="M${x} ${y}c-7 -6 -3 -15 0 -22c2 7 9 13 0 22z"/>`;
const windows = (x0: number, y0: number, cols: number, rows: number, dx: number, dy: number) => {
  let d = "";
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) d += `M${x0 + c * dx} ${y0 + r * dy}h${Math.round(dx * 0.5)}`;
  return `<path class="s t" d="${d}"/>`;
};
function gear(cx: number, cy: number, r: number, teeth: number, cls: string) {
  const pts: string[] = [];
  for (let i = 0; i < teeth * 4; i++) {
    const a = (i / (teeth * 4)) * Math.PI * 2;
    const rr = i % 4 < 2 ? r + 6 : r;
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(1)} ${(cy + rr * Math.sin(a)).toFixed(1)}`);
  }
  return `<path class="${cls}" d="M${pts.join("L")}Z"/><circle class="${cls === "f" ? "s" : "a"}" cx="${cx}" cy="${cy}" r="${Math.round(r / 3)}"/>`;
}

/** [year, word in the English title, drawing] */
const ART: [number, string, string][] = [
  [1954, "founded", `${ground}
    <rect class="f" x="40" y="112" width="120" height="36"/><path class="s t" d="M40 130h120M70 112v18M100 130v18M130 112v18"/>
    <rect class="f" x="84" y="84" width="40" height="28"/><path class="a w" d="M94 98h20"/>
    <path class="s" d="M60 112V30"/><path class="af" d="M60 32h40l-9 11 9 11H60Z"/>
    <path class="s" d="M150 96l-20 -20"/><path class="f" d="M128 74l-10 -18 18 10Z"/><path class="s" d="M150 96l6 6"/>`],
  [1961, "Barco", `
    <rect class="f" x="10" y="148" width="180" height="8"/><path class="s d" d="M20 152h160" style="stroke-width:1.6"/>
    <rect class="f" x="70" y="92" width="80" height="40" rx="3"/><path class="f" d="M96 92V62h40v30"/><path class="s" d="M90 62h52"/>
    <path class="s t" d="M104 70h24v14h-24Z"/>
    <circle class="f" cx="56" cy="124" r="24"/><path class="a w" d="M56 104v40M38 124h36"/><path class="s" d="M56 124L82 108"/>
    <circle class="f" cx="140" cy="134" r="14"/><circle class="af" cx="140" cy="134" r="5"/>
    <path class="s" d="M150 102h16v-8"/>`],
  [1976, "Hitachi", `${ground}
    <rect class="f" x="58" y="22" width="84" height="126"/><path class="s" d="M100 50V148"/>
    <rect class="f" x="70" y="50" width="60" height="98"/><path class="s" d="M100 50V148"/>
    <rect class="s" x="86" y="30" width="28" height="12" rx="2"/>
    <path class="af" d="M152 82l8 -10 8 10Z"/><path class="af" d="M152 92l8 10 8 -10Z"/>
    <path class="s" d="M84 98h.01M116 98h.01" style="stroke-width:4"/>`],
  [1956, "Clock", `${ground}${palm(36)}${palm(160)}
    <rect class="f" x="74" y="132" width="52" height="16"/><rect class="f" x="86" y="62" width="28" height="70"/>
    <rect class="f" x="80" y="30" width="40" height="34"/><path class="s" d="M78 30L100 8L122 30Z"/>
    <circle class="a" cx="100" cy="47" r="11"/><path class="a" d="M100 47V39M100 47l6 3"/>
    <path class="s t" d="M96 76v14M104 76v14M96 100v14M104 100v14"/><path class="s" d="M94 148v-8a6 6 0 0 1 12 0v8"/>`],
  [1968, "Shuaiba", `${ground}
    <rect class="f" x="36" y="40" width="18" height="108" rx="4"/><rect class="f" x="62" y="62" width="16" height="86" rx="4"/>
    <path class="s t" d="M36 64h18M36 88h18M36 112h18M62 86h16M62 110h16M45 40V28"/>
    <path class="s" d="M54 72h8M78 96h24v14"/>
    <path class="f" d="M100 148V112a28 8 0 0 1 56 0V148Z"/><path class="s t" d="M100 124h56M100 136h56"/>
    <path class="s" d="M172 148V36"/>${flame(172, 34)}`],
  [1976, "Salhia", `${ground}
    <rect class="f" x="28" y="70" width="144" height="78"/><path class="s" d="M22 70h156"/>
    <rect class="af" x="74" y="52" width="52" height="14" rx="2"/><path class="s" d="M100 66v4"/>
    <path class="s t" d="M38 84h124"/>${windows(40, 94, 9, 1, 14, 0).replace('class="s t"', 'class="s t"')}
    <path class="s" d="M84 148v-30a16 16 0 0 1 32 0v30M44 148v-22a11 11 0 0 1 22 0v22M134 148v-22a11 11 0 0 1 22 0v22"/>`],
  [1980, "3,000,000", `${ground}
    <rect class="f" x="36" y="118" width="22" height="30"/><rect class="f" x="68" y="98" width="22" height="50"/><rect class="f" x="100" y="76" width="22" height="72"/>
    <path class="a w" d="M32 104L72 80L96 88L144 48"/><path class="a w" d="M130 46L144 48L142 62"/>
    <ellipse class="f" cx="162" cy="142" rx="16" ry="5"/><ellipse class="f" cx="162" cy="133" rx="16" ry="5"/><ellipse class="f" cx="162" cy="124" rx="16" ry="5"/>
    <path class="s" d="M146 124v18M178 124v18"/>`],
  [1984, "Raed", `${ground}
    <path class="f" d="M24 148V84l46 -24 46 24v64Z"/><rect class="f" x="52" y="108" width="36" height="40"/>
    <path class="s t" d="M52 118h36M52 128h36M52 138h36"/><circle class="s" cx="70" cy="86" r="7"/>
    <rect class="f" x="126" y="124" width="24" height="24"/><rect class="f" x="154" y="124" width="24" height="24"/>
    <rect class="af" x="140" y="99" width="24" height="24"/><path class="s t" d="M138 124v24M166 124v24"/>`],
  [1986, "Finance", `${ground}
    <rect class="f" x="70" y="30" width="60" height="118"/><path class="s" d="M76 30v-8h48v8"/>
    <path class="a w" d="M92 22v-6a8 8 0 0 1 16 0v6"/>
    <path class="s t" d="M85 40v84M100 40v84M115 40v84M70 56h60M70 76h60M70 96h60M70 116h60"/>
    <path class="s" d="M90 148v-14a10 10 0 0 1 20 0v14"/>
    <rect class="f" x="30" y="104" width="40" height="44"/><rect class="f" x="130" y="104" width="40" height="44"/>
    ${windows(38, 116, 3, 2, 11, 14)}${windows(138, 116, 3, 2, 11, 14)}`],
  [1989, "Airport", `${ground}
    <path class="f" d="M66 148L94 72h12l28 76Z"/><path class="s d" d="M100 144V76"/>
    <path class="s" d="M40 148V92M50 148V92"/><path class="f" d="M32 92h26l-4 -14H36Z"/><path class="s" d="M45 78v-8"/>
    <path class="af" d="M112 64l58 -28c5 -2 9 1 6 4l-52 34Z"/><path class="af" d="M140 52l-12 -18h7l18 13Z"/><path class="af" d="M150 50l12 16h-7l-15 -11Z"/>`],
  [1991, "Rebuilding", `${ground}
    <path class="s" d="M58 148V30M68 148V30"/><path class="s t" d="M58 40L68 50L58 60L68 70L58 80L68 90L58 100L68 110L58 120L68 130L58 140"/>
    <path class="s" d="M36 30H176M63 30V16M63 16L176 30M63 16L36 30"/><rect class="f" x="34" y="30" width="16" height="10"/>
    <path class="a" d="M146 30V70"/><path class="a" d="M146 70a4 4 0 1 0 4 4"/><rect class="af" x="126" y="78" width="40" height="6"/>
    <path class="s" d="M104 148V104H180V148M104 126H180M129 104V148M154 104V148"/>`],
  [1994, "shareholding", `
    <path class="f" d="M50 26h82l18 18v104H50Z"/><path class="s" d="M132 26v18h18"/>
    <path class="a w" d="M66 46h40"/><path class="s t" d="M66 62h68M66 76h68M66 90h50M66 104h36"/>
    <circle class="af" cx="124" cy="120" r="14"/><path class="a w" d="M116 132l-4 16 12 -6 12 6 -4 -16"/>
    <circle class="s" cx="124" cy="120" r="7" style="stroke:#ffffff"/>`],
  [1998, "Waterfront", `
    <path class="s" d="M24 148h76"/><path class="s" d="M48 148L60 96L72 148"/>
    <path class="f" d="M30 102L96 84l2 6 -66 18Z"/><path class="a w" d="M30 102c-9 2 -11 15 -3 21"/><path class="s" d="M28 124V148"/>
    <circle class="f" cx="84" cy="128" r="10"/><path class="s" d="M84 128L90 90"/>
    <path class="s" d="M112 116h56l-8 9h-40Z"/><path class="af" d="M140 112V62l26 50Z"/><path class="s" d="M140 116V62"/>
    <path class="a" d="M106 136q10 -8 20 0t20 0t20 0t20 0M106 148q10 -8 20 0t20 0t20 0t20 0"/>`],
  [2004, "Edrasis", `${ground}
    <rect class="f" x="56" y="52" width="74" height="96"/><path class="s" d="M50 52h86"/>
    ${windows(64, 66, 4, 5, 16, 14)}<path class="s" d="M84 148v-18h18v18"/>
    <path class="af" d="M158 34l5 12 12 5 -12 5 -5 12 -5 -12 -12 -5 12 -5Z"/><path class="af" d="M146 74l2.5 6 6 2.5 -6 2.5 -2.5 6 -2.5 -6 -6 -2.5 6 -2.5Z"/>`],
  [2005, "Hamra", `${ground}
    <rect class="f" x="56" y="130" width="96" height="18"/>
    <path class="f" d="M78 130V14H116C116 60 140 92 132 130Z"/>
    <path class="a w" d="M98 14C98 58 122 96 114 130"/>
    <path class="s t" d="M80 26h16M80 38h16M80 50h16M80 62h16M80 74h16M80 86h16M80 98h16M80 110h16M80 122h16"/>`],
  [2006, "Cardiac", `${ground}
    <rect class="f" x="34" y="66" width="132" height="82"/><rect class="f" x="78" y="40" width="44" height="108"/>
    <path class="af" d="M100 72c-6 -9 -19 -3 -13 8l13 13 13 -13c6 -11 -7 -17 -13 -8z"/>
    ${windows(42, 80, 2, 3, 16, 16)}${windows(130, 80, 2, 3, 16, 16)}
    <path class="a w" d="M20 124h40l6 -12 8 24 6 -12h10"/><path class="s" d="M90 148v-18h20v18"/>`],
  [2008, "effluent", `${ground}
    <path class="f" d="M22 118v18a36 10 0 0 0 72 0v-18"/><ellipse class="f" cx="58" cy="118" rx="36" ry="10"/><ellipse class="s t" cx="58" cy="118" rx="18" ry="5"/>
    <path class="s" d="M22 118h72"/>
    <path class="f" d="M118 128v12a28 8 0 0 0 56 0v-12"/><ellipse class="f" cx="146" cy="128" rx="28" ry="8"/>
    <path class="s" d="M94 132h24"/>
    <path class="af" d="M146 54c0 0 -15 17 -15 28a15 15 0 0 0 30 0c0 -11 -15 -28 -15 -28z"/>`],
  [2013, "Hitachi", `${ground}${gear(80, 92, 30, 10, "f")}${gear(136, 76, 22, 8, "af")}
`],
  [2015, "15,600,000", `${ground}
    <rect class="f" x="28" y="126" width="20" height="22"/><rect class="f" x="56" y="112" width="20" height="36"/><rect class="f" x="84" y="94" width="20" height="54"/>
    <rect class="f" x="112" y="74" width="20" height="74"/><rect class="af" x="140" y="48" width="20" height="100"/>
    <path class="a w" d="M150 38V14M140 24l10 -10 10 10"/>`],
  [2016, "Zour", `${ground}
    <rect class="f" x="26" y="38" width="26" height="110"/><rect class="f" x="58" y="62" width="22" height="86"/>
    ${windows(32, 50, 2, 6, 10, 15)}${windows(63, 74, 2, 5, 9, 14)}
    <path class="f" d="M96 148V118a26 9 0 0 1 52 0V148Z"/><path class="s t" d="M96 132h52"/>
    <rect class="f" x="158" y="58" width="12" height="90"/>${flame(164, 56)}
    <path class="s" d="M148 128h10"/>`],
  [2022, "expansion", `
    <path class="f" d="M14 148q40 -30 82 -8q42 -22 90 8Z"/><path class="g" d="M14 148h172"/>${palm(44, 40)}
    <path class="af" d="M130 26a22 22 0 0 1 22 22c0 18 -22 40 -22 40s-22 -22 -22 -40a22 22 0 0 1 22 -22z"/>
    <circle class="s" cx="130" cy="48" r="8" style="stroke:#ffffff"/>`],
  [2023, "Branch", `${ground}${palm(30)}${palm(166)}
    <rect class="f" x="58" y="66" width="84" height="82"/><path class="s" d="M52 66h96"/>
    ${windows(66, 78, 4, 3, 18, 16)}<path class="s" d="M90 148v-20h20v20"/>
    <path class="s" d="M122 66V22"/><path class="af" d="M122 24h30l-7 8 7 8h-30Z"/>`],
  [2024, "Khobar", `${ground}
    <rect class="f" x="24" y="100" width="152" height="48"/><path class="f" d="M46 100a54 34 0 0 1 108 0Z"/>
    <path class="s t" d="M73 78V100M100 66V100M127 78V100M54 88h92"/>
    <path class="s" d="M88 148v-22a12 12 0 0 1 24 0v22"/>${windows(34, 114, 3, 2, 14, 14)}${windows(128, 114, 3, 2, 14, 14)}
    <circle class="a w" cx="164" cy="40" r="16"/><path class="a" d="M148 40h32M164 24c-8 9 -8 23 0 32c8 -9 8 -23 0 -32"/>`],
  [2025, "MEP", `${ground}
    <rect class="f" x="36" y="28" width="36" height="120"/><rect class="f" x="80" y="50" width="32" height="98"/>
    ${windows(43, 40, 2, 7, 14, 14)}${windows(86, 62, 2, 6, 13, 14)}
    <path class="af" d="M156 34L132 90h20l-10 50 32 -66h-20l14 -40Z"/>`],
  [2026, "Terascale", `${ground}
    <rect class="f" x="38" y="70" width="38" height="78" rx="2"/><rect class="f" x="81" y="70" width="38" height="78" rx="2"/><rect class="f" x="124" y="70" width="38" height="78" rx="2"/>
    <path class="s t" d="M44 84h18M44 98h18M44 112h18M44 126h18M87 84h18M87 98h18M87 112h18M87 126h18M130 84h18M130 98h18M130 112h18M130 126h18"/>
    <path class="a" d="M68 84h.01M68 98h.01M111 84h.01M111 112h.01M154 98h.01M154 126h.01" style="stroke-width:5"/>
    <path class="a w" d="M78 56a14 14 0 0 1 4 -27a20 20 0 0 1 38 -4a14 14 0 0 1 4 31Z"/>`],
];

function svg(body: string, theme: keyof typeof THEMES) {
  const t = THEMES[theme];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" fill="none" stroke-linecap="round" stroke-linejoin="round">
<style>.s{stroke:${t.ink};stroke-width:2.5}.t{stroke-width:1.6}.f{fill:${t.soft};stroke:${t.ink};stroke-width:2.5}.a{stroke:${t.accent};stroke-width:2.5}.w{stroke-width:3}.af{fill:${t.accent};stroke:none}.g{stroke:${t.ink};stroke-width:2;opacity:.35}.d{stroke-dasharray:6 7;stroke-width:2}</style>
${body.replace(/\n\s*/g, "")}
</svg>`;
}

async function preview(outDir: string) {
  fs.mkdirSync(outDir, { recursive: true });
  const cell = 240, cols = 6, rows = Math.ceil(ART.length / cols);
  for (const theme of ["light", "dark"] as const) {
    const tiles = await Promise.all(ART.map(async ([y, w, body], i) => ({
      input: await sharp(Buffer.from(svg(body, theme))).png().toBuffer(),
      left: (i % cols) * cell + 20, top: Math.floor(i / cols) * cell + 30,
      label: `${y} ${w}`,
    })));
    const labels = tiles.map((t) => ({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${cell}" height="24"><text x="4" y="16" font-family="Arial" font-size="13" fill="${theme === "light" ? "#666" : "#999"}">${t.label}</text></svg>`), left: t.left - 16, top: t.top - 28 }));
    await sharp({ create: { width: cols * cell, height: rows * cell, channels: 4, background: theme === "light" ? "#faf8f4" : "#101113" } })
      .composite([...tiles.map(({ input, left, top }) => ({ input, left, top })), ...labels]).png().toFile(path.join(outDir, `milestones-${theme}.png`));
  }
  console.log("contact sheets written to", outDir);
}

async function apply(replaceYears: number[] = []) {
  const db = new PrismaClient();
  const root = path.resolve(process.env.UPLOAD_DIR ?? "./uploads", "public", "milestones");
  const rows = await db.milestone.findMany();
  let done = 0;
  for (const [year, word, body] of ART) {
    const m = rows.find((r) => r.year === year && r.titleEn.toLowerCase().includes(word.toLowerCase()));
    if (!m) { console.log(`skip ${year} ${word}: no matching milestone`); continue; }
    const replacing = replaceYears.includes(year);
    if ((m.imagePath || m.imageDarkPath) && !replacing) { console.log(`skip ${year} ${m.titleEn}: already has a picture`); continue; }
    const dir = path.join(root, m.id);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "art-light.svg"), svg(body, "light"));
    fs.writeFileSync(path.join(dir, "art-dark.svg"), svg(body, "dark"));
    // only fills empty fields: never replaces a picture someone uploaded
    const r = await db.milestone.updateMany({ where: replacing ? { id: m.id } : { id: m.id, imagePath: null, imageDarkPath: null }, data: { imagePath: `/media/milestones/${m.id}/art-light.svg`, imageDarkPath: `/media/milestones/${m.id}/art-dark.svg` } });
    if (r.count) { done++; console.log(`set  ${year} ${m.titleEn}`); }
  }
  if (done) await db.auditLog.create({ data: { userId: null, action: "updated", entity: "milestone", summary: replaceYears.length ? `Replaced the timeline pictures of ${replaceYears.join(", ")} with illustrations (light + dark)` : `Added timeline illustrations (light + dark) to ${done} milestones that had no picture` } });
  console.log(`${done} milestones updated`);
  await db.$disconnect();
}

const [cmd, arg] = process.argv.slice(2);
if (cmd === "preview") preview(arg ?? "./milestone-preview").catch((e) => { console.error(e); process.exit(1); });
else if (cmd === "replace") apply((arg ?? "").split(",").map(Number).filter(Boolean)).catch((e) => { console.error(e); process.exit(1); });
else if (cmd === "apply") apply().catch((e) => { console.error(e); process.exit(1); });
else console.log("usage: tsx scripts/milestone-art.ts preview <dir> | apply");
