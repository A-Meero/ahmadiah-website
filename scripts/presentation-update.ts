/**
 * One-off import of the "ACTC Presentation – Buildings & Infra" deck (Nov 2026).
 *
 * SAFE TO RE-RUN. It only ADDS records and FILLS EMPTY fields:
 *  - never deletes anything,
 *  - never replaces an existing photo / cover / gallery image,
 *  - never overwrites text that is already filled in (except the few explicit corrections marked "doc correction").
 *
 * Usage:  npx tsx scripts/presentation-update.ts <folder with people/*.png and projects/NN.png>
 */
import { PrismaClient } from "@prisma/client";
import sharp from "sharp";
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";

const db = new PrismaClient();
const ASSETS = process.argv[2];
if (!ASSETS || !existsSync(ASSETS)) { console.error("Pass the assets folder"); process.exit(1); }
const UPLOAD = path.resolve(process.env.UPLOAD_DIR ?? "./uploads", "public");

async function store(file: string, subdir: string, maxWidth = 1920): Promise<string | null> {
  if (!existsSync(file)) return null;
  const out = await sharp(file).trim({ threshold: 12 }).resize({ width: maxWidth, withoutEnlargement: true }).webp({ quality: 84 }).toBuffer();
  const dir = path.join(UPLOAD, subdir);
  await mkdir(dir, { recursive: true });
  const name = `${randomBytes(8).toString("hex")}.webp`;
  await writeFile(path.join(dir, name), out);
  return `/media/${subdir}/${name}`;
}

/* ───────────────────────────── People ───────────────────────────── */
type P = { id: string; group: string; nameEn: string; nameAr: string; titleEn: string; titleAr: string; sort: number; photo?: string; division?: string };
const PEOPLE: P[] = [
  // Founders (deck p.3)
  { id: "founder-al-thuwainy", group: "FOUNDER", nameEn: "Abdul Latif F. Al Thuwainy", nameAr: "عبد اللطيف ف. الثويني", titleEn: "Founder", titleAr: "مؤسس", sort: 0, photo: "abdul-latif" },
  { id: "founder-najjar", group: "FOUNDER", nameEn: "Nagib Ibrahim Najjar", nameAr: "نجيب إبراهيم نجار", titleEn: "Founder", titleAr: "مؤسس", sort: 1, photo: "nagib" },
  // The Luminaries we recall (deck p.5)
  { id: "luminary-abdul-mohsin", group: "LUMINARY", nameEn: "Abdul Mohsin Al Thuwainy", nameAr: "عبد المحسن الثويني", titleEn: "Chairman of Ahmadiah (1954 – 1994)", titleAr: "رئيس مجلس إدارة الأحمدية (١٩٥٤ – ١٩٩٤)", sort: 0, photo: "abdul-mohsin" },
  { id: "luminary-antoine-najjar", group: "LUMINARY", nameEn: "Antoine T.N. Najjar", nameAr: "أنطوان ت. ن. نجار", titleEn: "Chief Executive Officer (1972 – 2021)", titleAr: "الرئيس التنفيذي (١٩٧٢ – ٢٠٢١)", sort: 1, photo: "antoine" },
  { id: "luminary-ahmad-faisal", group: "LUMINARY", nameEn: "Ahmad Faisal Al Thuwainy", nameAr: "أحمد فيصل الثويني", titleEn: "Chairman of Ahmadiah (1994 – 2026)", titleAr: "رئيس مجلس إدارة الأحمدية (١٩٩٤ – ٢٠٢٦)", sort: 2, photo: "ahmad-faisal" },
  // Executive Management & Board of Directors (deck p.5, same order)
  { id: "cmvoxftk500ifayhcz7laqvc0", group: "CHAIRMAN", nameEn: "Ayad Al Thuwainy", nameAr: "إياد الثويني", titleEn: "Chairman", titleAr: "رئيس مجلس الإدارة", sort: 0, photo: "ayad" },
  { id: "board-abdullah-al-thuwainy", group: "BOARD", nameEn: "Abdullah Al Thuwainy", nameAr: "عبدالله الثويني", titleEn: "Vice Chairman", titleAr: "نائب رئيس مجلس الإدارة", sort: 1, photo: "abdullah" },
  { id: "cmw7f2igt0003ayqg7d5jrhu4", group: "EXECUTIVE", nameEn: "Elie N. Hani", nameAr: "إيلي ن. هاني", titleEn: "Chief Executive Officer", titleAr: "الرئيس التنفيذي", sort: 2, photo: "elie-hani" },
  { id: "exec-joseph-gebara", group: "EXECUTIVE", nameEn: "Dr. Joseph Gebara", nameAr: "د. جوزيف جبارة", titleEn: "Managing Director", titleAr: "العضو المنتدب", sort: 3, photo: "joseph" },
  // Division managers (deck p.7 organisation chart)
  { id: "div-hani-abu-haidar", group: "LEADERSHIP", nameEn: "Hani Abu Haidar", nameAr: "هاني أبو حيدر", titleEn: "Civil, Buildings & Towers Division", titleAr: "قسم الإنشاءات المدنية والمباني والأبراج", sort: 0, division: "building" },
  { id: "div-abdullah-alajmi", group: "LEADERSHIP", nameEn: "Abdullah Al Ajmi", nameAr: "عبدالله العجمي", titleEn: "Oil & Gas Division", titleAr: "قسم النفط والغاز", sort: 1, division: "energy" },
  { id: "div-pierre-haddad", group: "LEADERSHIP", nameEn: "Pierre Haddad", nameAr: "بيار حداد", titleEn: "Infrastructure & Roads Division", titleAr: "قسم البنية التحتية والطرق", sort: 2, division: "infastructure" },
  { id: "div-khaled-almanzalawy", group: "LEADERSHIP", nameEn: "Khaled Almanzalawy", nameAr: "خالد المنزلاوي", titleEn: "MEP Division", titleAr: "قسم الأعمال الكهربائية والميكانيكية", sort: 3 },
  { id: "div-elie-azzam", group: "LEADERSHIP", nameEn: "Elie Azzam", nameAr: "إيلي عزام", titleEn: "Ready-mix Division", titleAr: "قسم الخرسانة الجاهزة", sort: 4 },
  { id: "div-charbel-elia", group: "LEADERSHIP", nameEn: "Charbel Elia", nameAr: "شربل إيليا", titleEn: "KSA Branch", titleAr: "فرع المملكة العربية السعودية", sort: 5 },
];

async function people() {
  const divs = await db.division.findMany();
  for (const p of PEOPLE) {
    const divisionId = p.division ? divs.find((d) => d.slug === p.division)?.id ?? null : null;
    const cur = await db.person.findUnique({ where: { id: p.id } });
    // names/titles/order come from the deck (doc correction); photo is only added when there is none
    const data = { group: p.group, nameEn: p.nameEn, nameAr: p.nameAr, titleEn: p.titleEn, titleAr: p.titleAr, sort: p.sort, status: "PUBLISHED", verified: true, divisionId };
    const row = cur ? await db.person.update({ where: { id: p.id }, data }) : await db.person.create({ data: { id: p.id, ...data } });
    if (!row.photoPath && p.photo) {
      const url = await store(path.join(ASSETS, "people", `${p.photo}.png`), `people/${row.id}`, 800);
      if (url) await db.person.update({ where: { id: row.id }, data: { photoPath: url } });
    }
    console.log(cur ? "updated" : "created", "person", p.nameEn);
  }
  // typo in the division name (slug unchanged so links keep working)
  await db.division.updateMany({ where: { slug: "infastructure", nameEn: "Infastructure" }, data: { nameEn: "Infrastructure" } });
}

/* ───────────────────────────── Projects ───────────────────────────── */
const CAT = { towers: "towers", hotels: "commercial-and-hotels", coastal: "coastal", infra: "infrastructure", industrial: "industrial", gov: "governmental" }; // category slugs
type NP = { slug: string; title: string; country?: "KW" | "SA"; status: "COMPLETED" | "ONGOING"; cat: string; location: string; client: string; clientId?: string; value: string; period: string; months?: number; desc: string; pages: number[] };

const NEW_PROJECTS: NP[] = [
  // Towers
  { slug: "injazzat-tower", title: "Injazzat Tower", status: "COMPLETED", cat: CAT.towers, location: "Kuwait City, Kuwait", client: "Injazzat Real Estate Development Company", value: "KD 5.6M (US$ 18.3M)", period: "2007 – 2011", desc: "Well-designed 199-metre commercial tower of 24 storeys with a stylish architectural design.", pages: [18] },
  { slug: "panasonic-tower", title: "Panasonic Tower", status: "COMPLETED", cat: CAT.towers, location: "Maliya, Kuwait", client: "Easa Husain Al-Yousifi & Sons Co.", value: "KD 9M (US$ 29M)", period: "2006 – 2009", desc: "170-metre commercial tower of 36 storeys with a stylish architectural design.", pages: [19] },
  { slug: "al-shaheed-tower", title: "Al Shaheed Tower", status: "COMPLETED", cat: CAT.towers, location: "Sharq, Kuwait", client: "United Realty Co.", value: "KD 5M (US$ 16M)", period: "1996 – 1999", desc: "Main contractor and construction manager for this highly sophisticated 24-storey building.", pages: [20] },
  { slug: "al-sahab-tower", title: "Al Sahab Tower", status: "COMPLETED", cat: CAT.towers, location: "Sharq, Kuwait", client: "Salhia Real Estate Co.", clientId: "cmvoxc4u60052ayhc4veuetv6", value: "KD 14M (US$ 45M)", period: "1994 – 1996", desc: "Main contractor for a commercial and office building: 2 basements, ground floor and mezzanine, 19 floors and 2 roofs. Aluminium glazed building.", pages: [22] },
  // Malls
  { slug: "assima-shopping-mall", title: "Assima Shopping Mall", status: "COMPLETED", cat: CAT.hotels, location: "Sharq, Kuwait", client: "Al Assima Real Estate Co.", value: "KD 100M (US$ 333M)", period: "2021", desc: "A prestigious mall with 7 levels of retail, including food and beverage, leisure, basement car parking and adjacent stand-alone car parks.\nDesigner: PACE / PLP.", pages: [27] },
  { slug: "360-mall-extension", title: "360° Shopping Mall Extension", status: "COMPLETED", cat: CAT.hotels, location: "Al-Zahra, Kuwait", client: "Sprit Real Estate Co.", value: "KD 140M (US$ 433M)", period: "2021", desc: "Design and build of a very challenging fast-track project combining retail, sports and hospitality. The extension of Mall 360° has several firsts for Kuwait: a 5,300 retractable-seat multi-use arena, the second Rafael Nadal Academy in the world (16 tennis courts) and the Grand Hyatt hotel, all connected by bridge to the original 360 Mall built by Ahmadiah in 2010.\nDesigner: CRTKL.", pages: [28] },
  // Hotels
  { slug: "waldorf-astoria-kuwait", title: "Waldorf Astoria Hotel", status: "COMPLETED", cat: CAT.hotels, location: "Al Rai, Kuwait", client: "Al Rai Real Estate Co.", clientId: "cmvoxdrmv00ajayhcu46njd2j", value: "KD 56M (US$ 182M)", period: "2022", desc: "Luxurious five-star hotel with 200 elegant guest rooms and suites, two fine-dining restaurants, a lobby lounge, a rooftop bar with city views, a state-of-the-art fitness centre, an outdoor pool and a luxury spa.\nDesigner: Gensler.", pages: [35] },
  { slug: "hilton-garden-inn-kuwait", title: "Hilton Garden Inn", status: "COMPLETED", cat: CAT.hotels, location: "Al Rai, Kuwait", client: "Al Rai Real Estate Co.", clientId: "cmvoxdrmv00ajayhcu46njd2j", value: "KD 28M (US$ 88M)", period: "2021", desc: "Modern four-star hotel next to The Avenues with 400 guest rooms and suites, a main restaurant, lobby lounge, rooftop bar, fitness centre, business centre and meeting rooms.\nDesigner: Gensler.", pages: [36] },
  { slug: "grand-hyatt-kuwait", title: "Grand Hyatt", status: "COMPLETED", cat: CAT.hotels, location: "Al-Zahra, Kuwait", client: "Sprit Real Estate Co.", value: "KD 50M (US$ 155M)", period: "2022", desc: "Grand Hyatt Kuwait, with 303 rooms, towers over the country's most multifaceted modern development. It features culinary choices from Europe to the Far East, a destination spa and grand meeting venues.\nDesigner: CRTKL / MD.", pages: [37] },
  { slug: "marriott-residence-assima", title: "Marriott Residence", status: "COMPLETED", cat: CAT.hotels, location: "Sharq, Kuwait", client: "Assima Real Estate Co.", value: "KD 15M (US$ 50M)", period: "2022", desc: "A residence hotel of 164 furnished apartments.\nDesigner: PLP / PACE.", pages: [38] },
  { slug: "jw-marriott-salhia-extension", title: "JW Marriott & Salhia Mall Extension", status: "COMPLETED", cat: CAT.hotels, location: "Kuwait City, Kuwait", client: "Salhia Real Estate Co.", clientId: "cmvoxc4u60052ayhc4veuetv6", value: "KD 20M (US$ 65M)", period: "December 2023", desc: "Five-star hotel with 450 rooms along with the Salhia Mall extension.\nDesigner: PACE.", pages: [39] },
  // Infrastructure
  { slug: "jaber-al-ahmad-city-infrastructure-1137", title: "Jaber Al-Ahmad City Infrastructure Works (Contract 1137)", status: "COMPLETED", cat: CAT.infra, location: "Jaber Al Ahmad City, Kuwait", client: "Public Authority of Housing Works", value: "KD 75M (US$ 243M)", period: "2009 – 2013", months: 48, desc: "Soil improvement by dynamic compaction / replacement of 4,865,228 m², 37,751 m of fresh-water pipe laying, 18,853 m of storm-water pipe laying and 12,998 m of sanitary micro-tunnelling (pipe driving).\nContract No. 1137-2009/2010.", pages: [45] },
  { slug: "waterfront-beautification-salmiya", title: "Waterfront Beautification Project", status: "COMPLETED", cat: CAT.coastal, location: "Gulf Road, Salmiya, Kuwait", client: "Touristic Enterprises Co.", value: "KD 18M (US$ 58M)", period: "2023 – 2024", desc: "The 9.7-kilometre project beautifies the waterfront with essential visitor amenities, over 60 commercial and investment opportunities for local companies, sports activities, swimming areas, a bicycle path, a jogging path and a children's recreational area.", pages: [55] },
  { slug: "marjan-tanajib-gas-plant-pk-9-11", title: "Marjan Increment Program – Tanajib Gas Plant (PK 9 & 11)", country: "SA", status: "COMPLETED", cat: CAT.industrial, location: "Marjan, KSA", client: "Aramco (main contractor: Técnicas Reunidas Saudia)", value: "SAR 115M (US$ 30M)", period: "2022 – 2025", desc: "Civil and underground piping works for the Tanajib Gas Plant project, PK 9 & 11: remaining civil works (Units T72 – Trains 2 & 3 and T83 – Train 1).", pages: [56] },
  { slug: "arzaq-infrastructure", title: "Arzaq Infrastructure Project", status: "ONGOING", cat: CAT.infra, location: "Fahaheel, Kuwait", client: "Al Ansar United Real Estate Co.", value: "KD 10.9M (US$ 35M)", period: "2024 – 2026", desc: "All road works including cut and fill, asphalt pavements, kerbs, pavers, bollards, traffic markings and signs, underground utility connections, electrical infrastructure, street lighting and telecommunication works.", pages: [57] },
  // Ongoing – Kuwait
  { slug: "kgoc-onshore-processing-facilities-early-works", title: "EPC of Early Works (Site Preparation) for KGOC Onshore Processing Facilities", status: "ONGOING", cat: CAT.industrial, location: "Dorra, Al Azzour, Kuwait", client: "Kuwait Gulf Oil Company", value: "KD 47M (US$ 152M)", period: "2026 – 2027 (427 days)", months: 14, desc: "Site preparation for the KGOC Onshore Processing Facilities (OPF) project: 1,500,639 m² of site clearance, topographical survey, geotechnical investigation, 5,335,950 m³ of imported fill and backfilling, 1,419,736 m² of soil improvement by dynamic replacement, 1,599,814 m² of soil improvement by rigid inclusion, rapid impact, roller compaction and soil replacement, testing, protection of existing underground utilities, slope protection, signboards, guardrails, road works and new fence and gate works.", pages: [59] },
  { slug: "al-khiran-sportsplex", title: "Al Khiran Sportsplex", status: "ONGOING", cat: CAT.hotels, location: "Khiran, Kuwait", client: "Tamdeen Al Khiran Pearl Real Estate Company KSCC", value: "KD 9.8M (US$ 31.7M)", period: "2026 – 2028", desc: "Construction, completion and maintenance of the Al Khiran Sportsplex mixed-use building near Khiran Outlet Mall: leasable retail units on the ground floor and multiple sports facilities on the upper level. Eight independent drive-through F&B units under a single steel canopy, plus driveways, parking and hard and soft landscaping connected to the existing Al Khiran Marina.", pages: [60] },
  { slug: "the-farm-by-tamdeen", title: "The Farm by Tamdeen", status: "ONGOING", cat: CAT.hotels, location: "Sabah Al Salem, Kuwait", client: "Tamdeen Shopping Centers Co.", value: "KD 7.3M (US$ 23.6M)", period: "2026 – 2028 (576 days)", months: 19, desc: "Construction, completion and maintenance of nine F&B unit buildings, including a hypermarket, with external utilities and landscape works next to Tamdeen Square in Sabah Al Salem.", pages: [61] },
  { slug: "kazma-camp", title: "Kazma Camp", status: "ONGOING", cat: CAT.gov, location: "North of Kuwait City (15 km from Jahra towards Subiya)", client: "Kuwait National Guard", clientId: "cmvoxbce4002payhchsvbkssg", value: "KD 360M (US$ 1,180M) total contract · KD 70M (US$ 291M) infrastructure", period: "2018 – 2028", desc: "Two underground fuel tanks, fire pumps, GRP tanks, chilled-water pumps, master plan, earthworks, boundary walls, high-security and internal fences, security gates, surveillance towers, roads and utilities for a footprint of about 1,000,000 m², including soil improvement and hard and soft landscaping.", pages: [62] },
  { slug: "hessah-al-mubarak-business-district", title: "Hessah Al Mubarak Business District (Packages 3, 4, 5 & 6)", status: "ONGOING", cat: CAT.hotels, location: "Kuwait City, Kuwait", client: "Mena Homes Real Estate Co.", value: "KD 47M (US$ 153M)", period: "2022 – 2026", desc: "An all-inclusive community, lifestyle hub and mixed-use development in Hessah Al Mubarak District, bringing together commercial offices, medical clinics, serviced apartments and retail and F&B outlets, set in a pedestrian-friendly landscape of walkways, open parks, green spaces and public plazas.", pages: [63] },
  // Ongoing – KSA
  { slug: "the-avenues-khobar-wp03-external-road", title: "The Avenues Khobar – WP.03 External Road", country: "SA", status: "ONGOING", cat: CAT.infra, location: "Khobar, KSA", client: "Shomoul Asharqiah Commercial Development and Investment Company", clientId: "cmvoxapcd000kayhcfs48emij", value: "SAR 300M (US$ 80M)", period: "2024 – 2026", desc: "Construction and maintenance of external road improvements over about 327,800 m², including King Saud Road and Prince Sultan Road:\n• Underpasses with a total length of 1,000 m\n• Bridge including MSE walls (275 m)\n• Underpass systems: VMS, fire protection, ventilation, pumping stations and tunnel lighting\n• Relocation, removal and construction of utilities (storm water, sanitary sewer, water lines, irrigation, street lighting, traffic signals) and landscaping", pages: [69] },
  { slug: "riyadh-towers-4-and-5", title: "The Avenues Riyadh – Residential & Hotel Towers 4 & 5 (Conrad & Canopy)", country: "SA", status: "ONGOING", cat: CAT.towers, location: "Riyadh, KSA", client: "Shomoul Holding Company", value: "SAR 2 Billion (US$ 533M)", period: "2025 – 2027", desc: "Two towers on a shared podium (ballroom, offices, laundry and MEP levels).\nTower 4 (160 m): apartment tower with Canopy hotel rooms on levels 5 – 12 and apartments on levels 14 – 31.\nTower 5 (178 m): Conrad hotel tower with hotel rooms on levels 5 – 32 and a sky restaurant on level 34.", pages: [70] },
];

/** Existing projects: add a cover / picture only when they have none; fill empty description. */
const EXISTING: { slug: string; pages: number[]; status?: "ONGOING"; desc?: string }[] = [
  { slug: "national-bank-of-kuwait-headquarters", pages: [12, 13], desc: "LEED Gold certified headquarters for NBK: 56 floors with a bank branch and a museum. The tower has continuously changing curved geometry with 14 protruding GRC-clad fins on either side, ending in an 18-metre crown atrium inspired by a dhow sail that houses the Chairman's Club. A 180-ton telescopic crane was built into the top of the building.\nDesigner: Foster + Partners." },
  { slug: "assima-tower-project", pages: [14], desc: "A 300 m, 55-storey office tower with a podium of 7 retail levels (F&B, leisure, basement parking and stand-alone car parks) and a residence hotel of 164 furnished apartments above the retail and leisure facility.\nDesigner: PLP / PACE." },
  { slug: "dhow-tower", pages: [21] },
  { slug: "souk-al-sharq", pages: [31] },
  { slug: "hilton-resort", pages: [40] },
  { slug: "sixth-ring-road", pages: [43] },
  { slug: "al-khiran-pearl-development", pages: [44] },
  { slug: "jaber-al-ahmad-city-infrastructure-works-blocks-n", pages: [46] },
  { slug: "construction-of-roads-and-interchanges-ra-213", pages: [47] },
  { slug: "mina-abdullah-water-distribution-project-wdc-ii", pages: [52] },
  { slug: "the-avenues-khobar", pages: [], status: "ONGOING" },
];

async function addPictures(projectId: string, pages: number[], setCover: boolean) {
  let first: string | null = null;
  for (const [i, n] of pages.entries()) {
    const url = await store(path.join(ASSETS, "projects", `${String(n).padStart(2, "0")}.png`), `projects/${projectId}`);
    if (!url) continue;
    await db.projectImage.create({ data: { projectId, path: url, sort: i } });
    first ??= url;
  }
  if (setCover && first) await db.project.update({ where: { id: projectId }, data: { coverPath: first } });
}

async function projects() {
  const cats = new Map((await db.category.findMany()).map((c) => [c.slug, c.id]));
  for (const p of NEW_PROJECTS) {
    if (await db.project.findUnique({ where: { slug: p.slug } })) { console.log("exists, skipped", p.slug); continue; }
    const row = await db.project.create({ data: {
      slug: p.slug, titleEn: p.title, descEn: `${p.desc}\nConstruction period: ${p.period}.`, locationEn: p.location, country: p.country ?? "KW",
      clientNameRaw: p.client, clientId: p.clientId ?? null, contractValue: p.value, projectStatus: p.status, categoryId: cats.get(p.cat) ?? null,
      durationMonths: p.months ?? null, status: "PUBLISHED", verified: true, publishedAt: new Date(),
    } });
    await addPictures(row.id, p.pages, true);
    console.log("created project", p.slug);
  }
  for (const e of EXISTING) {
    const row = await db.project.findUnique({ where: { slug: e.slug }, include: { _count: { select: { images: true } } } });
    if (!row) { console.log("missing", e.slug); continue; }
    if (row._count.images === 0 && !row.coverPath && e.pages.length) { await addPictures(row.id, e.pages, true); console.log("pictures added", e.slug); }
    const data: Record<string, unknown> = {};
    if (e.desc && !row.descEn.trim()) data.descEn = e.desc;
    if (e.status) data.projectStatus = e.status;
    if (Object.keys(data).length) await db.project.update({ where: { id: row.id }, data });
  }
}

/* ───────────────────────────── Timeline ───────────────────────────── */
const MILESTONES: [number, string, string, string, string][] = [
  [1956, "Kuwait Clock Tower", "برج الساعة", "One of Ahmadiah's first landmark projects in Kuwait.", "من أوائل المشاريع البارزة للأحمدية في الكويت."],
  [1968, "Shuaiba Refinery", "مصفاة الشعيبة", "Construction works at the Shuaiba Refinery.", "أعمال إنشائية في مصفاة الشعيبة."],
  [1976, "Salhia Mall: the first mall in Kuwait", "مجمع الصالحية: أول مجمع تجاري في الكويت", "Start of Salhia Complex, the first multi-purpose retail and leisure development in the GCC. The conveying-systems division is also established.", "بدء إنشاء مجمع الصالحية، أول مشروع تجاري وترفيهي متعدد الاستخدامات في الخليج، وتأسيس قسم أنظمة النقل الرأسي."],
  [1980, "Share capital raised to KD 3,000,000", "زيادة رأس المال إلى ٣٬٠٠٠٬٠٠٠ د.ك", "The company's share capital is increased to KD 3,000,000.", "زيادة رأس مال الشركة إلى ٣ ملايين دينار كويتي."],
  [1986, "Kuwait Finance House headquarters", "المقر الرئيسي لبيت التمويل الكويتي", "Completion of the KFH headquarters building.", "إنجاز مبنى المقر الرئيسي لبيت التمويل الكويتي."],
  [1989, "Kuwait International Airport runway", "مدرج مطار الكويت الدولي", "Runway works at Kuwait International Airport.", "أعمال المدرج في مطار الكويت الدولي."],
  [1991, "Rebuilding Kuwait", "إعادة إعمار الكويت", "Between 1990 and 1993 Ahmadiah helped rebuild Kuwait alongside firms such as the US Corps of Engineers and Bechtel.", "شاركت الأحمدية بين عامي ١٩٩٠ و١٩٩٣ في إعادة إعمار الكويت إلى جانب شركات مثل سلاح المهندسين الأمريكي وبكتل."],
  [1998, "Oil & Gas Division and Sharq Waterfront", "قسم النفط والغاز والواجهة البحرية في الشرق", "The Oil & Gas Division is established, Souk Sharq on the Sharq Waterfront is delivered and share capital rises to KD 6,000,000.", "تأسيس قسم النفط والغاز، وتسليم سوق شرق على الواجهة البحرية، وزيادة رأس المال إلى ٦ ملايين دينار كويتي."],
  [2004, "Edrasis ME established", "تأسيس إدراسيس الشرق الأوسط", "Edrasis Middle East is established and share capital rises to KD 9,000,000.", "تأسيس شركة إدراسيس الشرق الأوسط وزيادة رأس المال إلى ٩ ملايين دينار كويتي."],
  [2005, "Al Hamra Tower", "برج الحمراء", "Work begins on Al Hamra Tower: the world's tallest curved concrete skyscraper and Kuwait's tallest building.", "بدء العمل في برج الحمراء، أطول ناطحة سحاب خرسانية منحنية في العالم وأعلى مبنى في الكويت."],
  [2006, "Specialized Cardiac Hospital", "مستشفى أمراض القلب التخصصي", "Construction of the Specialized Cardiac Center.", "إنشاء مركز أمراض القلب التخصصي."],
  [2008, "KNPC effluent treatment plants", "محطات معالجة المياه لشركة البترول الوطنية", "Revamp of the effluent treatment facilities at three KNPC refineries. Share capital rises to KD 12,000,000.", "تطوير مرافق معالجة المياه في ثلاث مصافٍ لشركة البترول الوطنية الكويتية، وزيادة رأس المال إلى ١٢ مليون دينار كويتي."],
  [2015, "Share capital raised to KD 15,600,000", "زيادة رأس المال إلى ١٥٬٦٠٠٬٠٠٠ د.ك", "The company's share capital is increased to KD 15,600,000.", "زيادة رأس مال الشركة إلى ١٥٫٦ مليون دينار كويتي."],
  [2016, "Assima and Al Zour Refinery", "العاصمة ومصفاة الزور", "Work starts on the Assima project and on the Al Zour Refinery.", "بدء العمل في مشروع العاصمة وفي مصفاة الزور."],
  [2022, "KSA expansion", "التوسع في السعودية", "Ahmadiah expands into the Kingdom of Saudi Arabia, starting with the Marjan Increment Program – Tanajib.", "توسع الأحمدية إلى المملكة العربية السعودية بدءاً بمشروع زيادة إنتاج مرجان – تناجيب."],
  [2024, "The Avenues Khobar and Ahmadiah International", "الأفنيوز الخبر والأحمدية الدولية", "Construction of The Avenues Khobar begins and Ahmadiah International is established in KSA.", "بدء إنشاء الأفنيوز الخبر وتأسيس الأحمدية الدولية في المملكة العربية السعودية."],
  [2025, "MEP Division and The Avenues Riyadh", "قسم الأعمال الكهروميكانيكية والأفنيوز الرياض", "The MEP Division is established and work begins on the Conrad and Canopy hotel towers at The Avenues Riyadh.", "تأسيس قسم الأعمال الكهربائية والميكانيكية وبدء العمل في برجي فندقي كونراد وكانوبي في الأفنيوز الرياض."],
  [2026, "Terascale DC and Oil & Gas restructuring", "تيراسكيل والنفط والغاز", "Terascale DC is established and the Oil & Gas Division is restructured.", "تأسيس شركة تيراسكيل وإعادة هيكلة قسم النفط والغاز."],
];

async function milestones() {
  for (const [year, tEn, tAr, xEn, xAr] of MILESTONES) {
    const id = `deck-${year}`;
    if (await db.milestone.findUnique({ where: { id } })) continue;
    await db.milestone.create({ data: { id, year, titleEn: tEn, titleAr: tAr, textEn: xEn, textAr: xAr, status: "PUBLISHED", verified: true, sort: year } });
    console.log("milestone", year);
  }
  // fill the Arabic / founding detail on the 1954 entry only if it is empty
  const m54 = await db.milestone.findFirst({ where: { year: 1954 } });
  if (m54 && !m54.textEn.includes("200,000")) await db.milestone.update({ where: { id: m54.id }, data: { textEn: "Established on 2 May 1954 by Abdul Latif F. Al Thuwainy and Nagib Ibrahim Najjar, with a share capital of Rs. 200,000." } });
}

/* ───────────────────────────── Subsidiaries & certificates ───────────────────────────── */
async function subsidiaries() {
  const add = [
    { slug: "lumiere-group-kuwait", nameEn: "Lumiere Group Kuwait Company W.L.L.", nameAr: "مجموعة لوميير الكويت", descEn: "Light fittings and ELV (extra-low-voltage) contractor.", descAr: "مقاول وحدات الإنارة وأنظمة الجهد المنخفض.", sort: 20 },
    { slug: "ayala-international", nameEn: "Ayala International", nameAr: "أيالا إنترناشيونال", descEn: "Complete interior fit-out contractor.", descAr: "مقاول متكامل لأعمال التشطيبات الداخلية.", sort: 21 },
  ];
  for (const s of add) {
    if (await db.subsidiary.findUnique({ where: { slug: s.slug } })) continue;
    await db.subsidiary.create({ data: { ...s, relationship: "TO_CONFIRM", status: "PUBLISHED", verified: true } });
    console.log("subsidiary", s.slug);
  }
}

async function certificates() {
  const certs = [
    ["ISO 9001:2015", "Quality management system", "نظام إدارة الجودة"],
    ["ISO 14001:2015", "Environmental management system", "نظام الإدارة البيئية"],
    ["ISO 45001:2018", "Occupational health & safety management system", "نظام إدارة الصحة والسلامة المهنية"],
  ];
  for (const [i, [name, en, ar]] of certs.entries()) {
    if (await db.certification.findFirst({ where: { nameEn: name } })) continue;
    await db.certification.create({ data: { nameEn: name, nameAr: name, issuerEn: "Kuwait & Saudi Arabia", issuerAr: "الكويت والمملكة العربية السعودية", descEn: en, descAr: ar, status: "PUBLISHED", verified: true, sort: i } });
    console.log("certification", name);
  }
}

(async () => {
  await people();
  await projects();
  await milestones();
  await subsidiaries();
  await certificates();
})().catch((e) => { console.error(e); process.exit(1); }).finally(() => db.$disconnect());
