/**
 * Config for the generic content editor (/admin/content/<entity>).
 * Adding a field here adds it to the list, the form and the save action.
 */
import { ICON_LABELS } from "@/components/MilestoneIcon";

export type FieldKind = "text" | "textarea" | "number" | "float" | "select" | "check" | "image" | "datetime" | "url" | "email";
export type EntField = {
  name: string;            // form field name
  col?: string;            // db column when different (image fields: e.g. logoPath)
  label: string; kind: FieldKind; rtl?: boolean; required?: boolean; nullable?: boolean;
  options?: [string, string][]; dynamic?: "divisions" | "subsidiaryGroups"; hint?: string; rows?: number; wide?: boolean;
};
export type Entity = {
  key: string; model: "subsidiary" | "location" | "person" | "milestone" | "newsArticle" | "certification" | "keyFigure" | "subsidiaryGroup";
  singular: string; plural: string; blurb: string;
  titleField: string; slugFrom?: string; imageDir: string;
  statuses: string[]; hasSlug: boolean; hasUpdatedAt: boolean;
  orderBy: Record<string, "asc" | "desc">[];
  subtitle?: (row: any) => string;
  fields: EntField[];
  /** extra pictures (gallery) kept in their own table, e.g. the carousel of a subsidiary */
  gallery?: { model: "subsidiaryImage"; fk: "subsidiaryId"; label: string; hint: string };
};

const REL: [string, string][] = [["WHOLLY_OWNED", "Wholly owned subsidiary"], ["JOINT_VENTURE", "Joint venture"], ["ASSOCIATE", "Associate company"], ["TO_CONFIRM", "To be confirmed"]];
const GROUPS: [string, string][] = [["CHAIRMAN", "Chairman"], ["FOUNDER", "Founder"], ["LUMINARY", "Luminaries we recall (past chairmen / CEOs)"], ["BOARD", "Board of Directors"], ["LEADERSHIP", "Key people (CEO, GM, division managers)"], ["EXECUTIVE", "Executive management"], ["ADMIN_MGMT", "Administration"]];

export const ENTITIES: Record<string, Entity> = {
  figures: {
    key: "figures", model: "keyFigure", singular: "key figure", plural: "Key figures", blurb: "Numbers such as employees, equipment and projects. Published figures show on the About page (and on the Home page when ticked). Unpublish a figure to hide it without deleting it.",
    titleField: "labelEn", imageDir: "figures", statuses: ["DRAFT", "PUBLISHED"], hasSlug: false, hasUpdatedAt: true, orderBy: [{ sort: "asc" }],
    subtitle: (r) => [r.valueEn, r.showOnHome ? "Home + About" : r.showOnAbout ? "About" : "not shown on a page"].join(" · "),
    fields: [
      { name: "valueEn", label: "Number (English)", kind: "text", required: true, hint: "e.g. 10,000+ · KD 368M · 236+. Type {years} to show the company's age, worked out automatically from 1954." },
      { name: "valueAr", label: "Number (Arabic)", kind: "text", rtl: true, hint: "Leave empty to use the English number." },
      { name: "labelEn", label: "Label (English)", kind: "text", required: true, hint: "e.g. Employees" }, { name: "labelAr", label: "Label (Arabic)", kind: "text", rtl: true },
      { name: "sort", label: "Display order (smaller first)", kind: "number" },
      { name: "showOnAbout", label: "Show on the About page", kind: "check" },
      { name: "showOnHome", label: "Show in the numbers strip on the Home page (the first 4 ticked are used)", kind: "check" },
    ],
  },
  "subsidiary-groups": {
    key: "subsidiary-groups", model: "subsidiaryGroup", singular: "group", plural: "Subsidiary groups", blurb: "Headings the Subsidiaries page is split into, e.g. “Investments” or “Sub companies”. Pick the group on each subsidiary. Companies without a group are listed last.",
    titleField: "nameEn", imageDir: "subsidiary-groups", statuses: ["DRAFT", "PUBLISHED"], hasSlug: false, hasUpdatedAt: true, orderBy: [{ sort: "asc" }],
    fields: [
      { name: "nameEn", label: "Name (English)", kind: "text", required: true }, { name: "nameAr", label: "Name (Arabic)", kind: "text", rtl: true },
      { name: "descEn", label: "Short intro (English)", kind: "textarea", rows: 2 }, { name: "descAr", label: "Short intro (Arabic)", kind: "textarea", rows: 2, rtl: true },
      { name: "sort", label: "Display order (smaller first)", kind: "number" },
    ],
  },
  milestones: {
    key: "milestones", model: "milestone", singular: "milestone", plural: "Our story (timeline)", blurb: "Each published milestone appears on the Home and About timelines, ordered by year.",
    titleField: "titleEn", imageDir: "milestones", statuses: ["DRAFT", "PUBLISHED"], hasSlug: false, hasUpdatedAt: false, orderBy: [{ year: "asc" }, { sort: "asc" }],
    subtitle: (r) => String(r.year),
    fields: [
      { name: "year", label: "Year", kind: "number", required: true },
      { name: "sort", label: "Order within the same year", kind: "number" },
      { name: "titleEn", label: "Title (English)", kind: "text", required: true }, { name: "titleAr", label: "Title (Arabic)", kind: "text", rtl: true },
      { name: "textEn", label: "Text (English)", kind: "textarea", rows: 3 }, { name: "textAr", label: "Text (Arabic)", kind: "textarea", rows: 3, rtl: true },
      { name: "image", col: "imagePath", label: "Timeline picture: light mode", kind: "image", hint: "Shown on the opposite side of the text when the website is in light mode. A PNG or SVG with a transparent background works best." },
      { name: "imageDark", col: "imageDarkPath", label: "Timeline picture: dark mode", kind: "image", hint: "Shown in dark mode. Leave empty to use the light-mode picture shown in white (inverted), which suits black drawings on a transparent background. If only this one is uploaded, it is used in both modes." },
      { name: "icon", label: "Icon (next to the year)", kind: "select", nullable: true, options: [["", "Automatic (picked from the English title)"], ...Object.entries(ICON_LABELS)] },
    ],
  },
  certifications: {
    key: "certifications", model: "certification", singular: "certification", plural: "Certifications", blurb: "Certifications and accreditations shown on the About page (e.g. ISO 9001).",
    titleField: "nameEn", imageDir: "certifications", statuses: ["DRAFT", "PUBLISHED"], hasSlug: false, hasUpdatedAt: true, orderBy: [{ sort: "asc" }],
    subtitle: (r) => [r.issuerEn, r.number].filter(Boolean).join(" · "),
    fields: [
      { name: "nameEn", label: "Name (English)", kind: "text", required: true, hint: "e.g. ISO 9001:2015 Quality Management" }, { name: "nameAr", label: "Name (Arabic)", kind: "text", rtl: true },
      { name: "issuerEn", label: "Issued by (English)", kind: "text" }, { name: "issuerAr", label: "Issued by (Arabic)", kind: "text", rtl: true },
      { name: "number", label: "Certificate number", kind: "text" }, { name: "validUntil", label: "Valid until", kind: "text", hint: "Free text, e.g. “December 2027”." },
      { name: "descEn", label: "Description (English)", kind: "textarea", rows: 3 }, { name: "descAr", label: "Description (Arabic)", kind: "textarea", rows: 3, rtl: true },
      { name: "sort", label: "Display order (smaller first)", kind: "number" },
      { name: "image", col: "imagePath", label: "Badge or certificate picture", kind: "image", hint: "A logo / badge or a picture of the certificate." },
    ],
  },
  subsidiaries: {
    key: "subsidiaries", model: "subsidiary", singular: "subsidiary", plural: "Subsidiaries", blurb: "Group companies shown on the Home and Subsidiaries pages. Each one has its own page with a picture slideshow.",
    gallery: { model: "subsidiaryImage", fk: "subsidiaryId", label: "Picture slideshow", hint: "These pictures play as a slideshow on the subsidiary’s own page. The cover picture below is shown first." },
    titleField: "nameEn", slugFrom: "nameEn", imageDir: "subsidiaries", statuses: ["DRAFT", "PUBLISHED"], hasSlug: true, hasUpdatedAt: true, orderBy: [{ sort: "asc" }],
    subtitle: (r) => REL.find((o) => o[0] === r.relationship)?.[1] ?? "",
    fields: [
      { name: "nameEn", label: "Name (English)", kind: "text", required: true }, { name: "nameAr", label: "Name (Arabic)", kind: "text", rtl: true },
      { name: "groupId", label: "Group (heading on the Subsidiaries page)", kind: "select", dynamic: "subsidiaryGroups", nullable: true, hint: "Create groups under Admin → Subsidiary groups." },
      { name: "relationship", label: "Relationship to Ahmadiah", kind: "select", options: REL }, { name: "sort", label: "Display order", kind: "number" },
      { name: "descEn", label: "Description (English)", kind: "textarea", rows: 4 }, { name: "descAr", label: "Description (Arabic)", kind: "textarea", rows: 4, rtl: true },
      { name: "website", label: "Website", kind: "url", nullable: true },
      { name: "logo", col: "logoPath", label: "Logo / icon", kind: "image", hint: "JPG, PNG, WebP or SVG." },
      { name: "cover", col: "imagePath", label: "Cover picture", kind: "image", hint: "Shown on the Subsidiaries list and first in the slideshow." },
    ],
  },
  people: {
    key: "people", model: "person", singular: "person", plural: "People", blurb: "Founders, board and management shown on the Leadership page. Leadership page order: Founders, Luminaries, then Chairman + Board + Executive management (sorted by display order), then “Key people” = division managers.",
    titleField: "nameEn", imageDir: "people", statuses: ["DRAFT", "PUBLISHED"], hasSlug: false, hasUpdatedAt: true, orderBy: [{ group: "asc" }, { sort: "asc" }],
    subtitle: (r) => GROUPS.find((o) => o[0] === r.group)?.[1] ?? r.group,
    fields: [
      { name: "nameEn", label: "Name (English)", kind: "text", required: true }, { name: "nameAr", label: "Name (Arabic)", kind: "text", rtl: true },
      { name: "titleEn", label: "Job title (English)", kind: "text" }, { name: "titleAr", label: "Job title (Arabic)", kind: "text", rtl: true },
      { name: "group", label: "Group", kind: "select", options: GROUPS }, { name: "sort", label: "Display order (smaller first)", kind: "number" },
      { name: "divisionId", label: "Division (for division managers)", kind: "select", dynamic: "divisions", nullable: true, hint: "Leave empty for people who are not tied to one division." },
      { name: "bioEn", label: "Bio / letter (English)", kind: "textarea", rows: 5 }, { name: "bioAr", label: "Bio / letter (Arabic)", kind: "textarea", rows: 5, rtl: true },
      { name: "photo", col: "photoPath", label: "Photo", kind: "image" },
    ],
  },
  locations: {
    key: "locations", model: "location", singular: "location", plural: "Locations & contact", blurb: "Offices shown in the footer and on the Contact page.",
    titleField: "nameEn", slugFrom: "nameEn", imageDir: "locations", statuses: ["DRAFT", "PUBLISHED"], hasSlug: true, hasUpdatedAt: true, orderBy: [{ sort: "asc" }],
    subtitle: (r) => (r.isHeadOffice ? "Head office" : ""),
    fields: [
      { name: "nameEn", label: "Name (English)", kind: "text", required: true }, { name: "nameAr", label: "Name (Arabic)", kind: "text", rtl: true },
      { name: "addressEn", label: "Address (English)", kind: "textarea", rows: 2 }, { name: "addressAr", label: "Address (Arabic)", kind: "textarea", rows: 2, rtl: true },
      { name: "phone", label: "Phone", kind: "text" }, { name: "fax", label: "Fax", kind: "text" },
      { name: "email", label: "Email", kind: "email" }, { name: "sort", label: "Display order", kind: "number" },
      { name: "lat", label: "Latitude", kind: "float", nullable: true }, { name: "lng", label: "Longitude", kind: "float", nullable: true },
      { name: "hoursEn", label: "Opening hours (English)", kind: "text" }, { name: "hoursAr", label: "Opening hours (Arabic)", kind: "text", rtl: true },
      { name: "isHeadOffice", label: "This is the head office", kind: "check" },
    ],
  },
  news: {
    key: "news", model: "newsArticle", singular: "article", plural: "News", blurb: "Articles on the News page. Set a future date to schedule one.",
    titleField: "titleEn", slugFrom: "titleEn", imageDir: "news", statuses: ["DRAFT", "PUBLISHED", "ARCHIVED"], hasSlug: true, hasUpdatedAt: true, orderBy: [{ createdAt: "desc" }],
    subtitle: (r) => (r.publishAt ? new Date(r.publishAt).toLocaleDateString("en-GB") : ""),
    fields: [
      { name: "titleEn", label: "Title (English)", kind: "text", required: true }, { name: "titleAr", label: "Title (Arabic)", kind: "text", rtl: true },
      { name: "excerptEn", label: "Excerpt (English)", kind: "textarea", rows: 2 }, { name: "excerptAr", label: "Excerpt (Arabic)", kind: "textarea", rows: 2, rtl: true },
      { name: "bodyEn", label: "Body (English)", kind: "textarea", rows: 8 }, { name: "bodyAr", label: "Body (Arabic)", kind: "textarea", rows: 8, rtl: true },
      { name: "publishAt", label: "Publish date", kind: "datetime", nullable: true, hint: "Leave empty to publish immediately." },
      { name: "cover", col: "coverPath", label: "Cover image", kind: "image" },
    ],
  },
};
export const ENTITY_LIST = Object.values(ENTITIES);
