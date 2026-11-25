import { db } from "@/lib/db";
import { dict, type Locale } from "@/lib/i18n";

/** Everything the "Home page" admin screen controls is stored in the existing SiteSetting table (no schema change needed). */
export const HOME_KEYS = {
  mode: "hero.mode",           // "model" | "cover"
  projects: "hero.projectIds", // JSON array of project ids, in slideshow order
  model: "hero.modelPath",     // optional uploaded .glb used by the 3D hero
  text: "home.text",           // JSON { en: {...}, ar: {...} }: only the fields that were overridden
} as const;

/** The hero cover slideshow changes picture every 5 seconds. */
export const HERO_INTERVAL_MS = 5000;

export type HeroMode = "model" | "cover";

export type TextKey =
  | "heroEyebrow" | "heroTitle" | "heroSub" | "heroCta" | "heroCta2"
  | "aboutTitle" | "aboutText"
  | "vmTitle" | "visionTitle" | "visionText" | "missionTitle" | "missionText"
  | "projectsEyebrow" | "projectsTitle" | "projectsViewAll"
  | "ctaTitle" | "ctaSub";

export const TEXT_FIELDS: { key: TextKey; group: string; label: string; rows?: number }[] = [
  { key: "heroEyebrow", group: "Hero", label: "Small label above the title" },
  { key: "heroTitle", group: "Hero", label: "Title", rows: 2 },
  { key: "heroSub", group: "Hero", label: "Sub-title", rows: 2 },
  { key: "heroCta", group: "Hero", label: "Main button (opens Projects)" },
  { key: "heroCta2", group: "Hero", label: "Second button (opens Contact, cover hero only)" },
  { key: "aboutTitle", group: "About section", label: "Heading" },
  { key: "aboutText", group: "About section", label: "Paragraph", rows: 5 },
  { key: "vmTitle", group: "Vision & mission (shown on the Home and About pages)", label: "Section heading" },
  { key: "visionTitle", group: "Vision & mission (shown on the Home and About pages)", label: "Vision heading" },
  { key: "visionText", group: "Vision & mission (shown on the Home and About pages)", label: "Vision", rows: 3 },
  { key: "missionTitle", group: "Vision & mission (shown on the Home and About pages)", label: "Mission heading" },
  { key: "missionText", group: "Vision & mission (shown on the Home and About pages)", label: "Mission", rows: 4 },
  { key: "projectsEyebrow", group: "Projects section", label: "Small label" },
  { key: "projectsTitle", group: "Projects section", label: "Heading" },
  { key: "projectsViewAll", group: "Projects section", label: "“View all” button" },
  { key: "ctaTitle", group: "Call to action (red band)", label: "Heading" },
  { key: "ctaSub", group: "Call to action (red band)", label: "Text", rows: 2 },
];
export const TEXT_KEYS = TEXT_FIELDS.map((f) => f.key);

export type HomeText = Record<TextKey, string>;

/** The wording the site shows when nothing has been overridden. */
export function defaultText(l: Locale): HomeText {
  const d = dict[l];
  return l === "ar" ? {
    heroEyebrow: d.hero.eyebrow, heroTitle: d.hero.title, heroSub: d.hero.sub, heroCta: d.hero.cta, heroCta2: "تواصل معنا",
    aboutTitle: d.sections.about,
    aboutText: "تأسست الأحمدية عام ١٩٥٤ على يد عبد اللطيف ف. الثويني ونجيب إبراهيم نجار، انطلاقاً من إيمانهما بأن بناء المشاريع يبدأ ببناء العلاقات. ومنذ ذلك الحين واصلت الشركة نموها لتصبح من الأسماء الرائدة في الهندسة المدنية وإنشاء المباني في الكويت.",
    vmTitle: "الرؤية والرسالة", visionTitle: "رؤيتنا", missionTitle: "رسالتنا",
    visionText: "أن نكون المقاول الأكثر ثقة في المنطقة، ننفّذ معالم تجسّد الجودة والسلامة، ونبني علاقات تدوم لأجيال قادمة.",
    missionText: "تنفيذ كل مشروع بجودة عالية وسلامة والتزام دقيق بالمواعيد، من خلال الاستثمار في كوادرنا وتبنّي الابتكار، والتعامل مع كل عميل كشريك تقوم علاقتنا به على الرضا والثقة والوفاء.",
    projectsEyebrow: "أعمالنا", projectsTitle: "مشاريع مختارة", projectsViewAll: "عرض كل المشاريع",
    ctaTitle: d.home.ctaTitle, ctaSub: d.home.ctaSub,
  } : {
    heroEyebrow: d.hero.eyebrow, heroTitle: d.hero.title, heroSub: d.hero.sub, heroCta: d.hero.cta, heroCta2: "Contact us",
    aboutTitle: d.sections.about,
    aboutText: "Ahmadiah was established in 1954 by Abdul Latif F. Al Thuwainy and Nagib Ibrahim Najjar, with the belief that building projects starts with building relationships. Since then it has grown to become a leading name in civil engineering and building construction in Kuwait.",
    vmTitle: "Vision & mission", visionTitle: "Our vision", missionTitle: "Our mission",
    visionText: "To be the region's most trusted builder, delivering landmarks that stand for quality and safety, and relationships that last for generations.",
    missionText: "To deliver every project with quality, safety and on-time precision, by investing in our people, embracing innovation and treating every client as a partner, in a relationship built on satisfaction, trust and fidelity.",
    projectsEyebrow: "Our work", projectsTitle: "Selected projects", projectsViewAll: "View all projects",
    ctaTitle: d.home.ctaTitle, ctaSub: d.home.ctaSub,
  };
}

/** Small fixed labels that are not edited from the dashboard. */
export const uiLabels = (l: Locale) => l === "ar"
  ? { project: "مشروع للأحمدية", all: "الكل", none: "ستظهر المشاريع هنا فور نشرها.", slide: "الشريحة" }
  : { project: "An Ahmadiah project", all: "All", none: "Projects will appear here once they are published.", slide: "Slide" };

function json<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  try { return JSON.parse(raw) as T; } catch { return fallback; }
}

export type HomeSettings = {
  mode: HeroMode;
  projectIds: string[];
  modelPath: string | null;
  /** only the overridden fields, per language (empty strings are removed) */
  overrides: Record<Locale, Partial<HomeText>>;
};

export async function getHomeSettings(): Promise<HomeSettings> {
  const rows = await db.siteSetting.findMany({ where: { key: { in: Object.values(HOME_KEYS) } } });
  const m = new Map(rows.map((r) => [r.key, r.value]));
  const ids = json<unknown>(m.get(HOME_KEYS.projects), []);
  const text = json<Partial<Record<Locale, Partial<HomeText>>>>(m.get(HOME_KEYS.text), {});
  const clean = (o: Partial<HomeText> | undefined) => {
    const out: Partial<HomeText> = {};
    for (const k of TEXT_KEYS) { const v = o?.[k]; if (typeof v === "string" && v.trim()) out[k] = v.trim(); }
    return out;
  };
  return {
    mode: m.get(HOME_KEYS.mode) === "cover" ? "cover" : "model",
    projectIds: Array.isArray(ids) ? ids.filter((x): x is string => typeof x === "string") : [],
    modelPath: m.get(HOME_KEYS.model) || null,
    overrides: { en: clean(text.en), ar: clean(text.ar) },
  };
}

/** Defaults with the dashboard overrides applied on top. */
export const homeText = (l: Locale, s: HomeSettings): HomeText => ({ ...defaultText(l), ...s.overrides[l] });
