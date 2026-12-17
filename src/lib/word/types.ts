import "server-only";
/**
 * Which admin entries can be exported to / imported from Word, and how each maps onto its normal edit form.
 * Importing builds exactly the form the edit page would send and runs it through the same save action,
 * so validation, data-entry approval requests and the activity log all work as usual.
 */
import { db } from "@/lib/db";
import { ENTITIES, type Entity } from "@/lib/admin-entities";
import { toDayInput, toKwInput } from "@/lib/dates";
import type { Role } from "@/lib/roles";
import { saveProject } from "@/app/admin/(panel)/projects/actions";
import { saveClient } from "@/app/admin/(panel)/clients/actions";
import { saveEntity } from "@/app/admin/(panel)/content/[entity]/actions";
import { saveVacancy } from "@/app/admin/(panel)/vacancies/actions";
import { saveCategory, saveDivision } from "@/app/admin/(panel)/divisions/actions";

export type WKind = "line" | "multi" | "choice" | "check" | "int" | "float" | "date" | "datetime";
export type WField = { key: string; label: string; kind: WKind; rtl?: boolean; hint?: string; options?: [string, string][]; required?: boolean; section?: string };
export type WSlot = { key: string; label: string; hint?: string; file: string; remove: string };
export type Loaded = {
  id: string | null;
  title: string;
  version: string;                         // updatedAt, to warn when the entry changed after the download
  values: Record<string, string>;          // current values, exactly as the edit form would send them
  images: Record<string, string | null>;   // single pictures: slot key → current path
  gallery: { id: string; path: string }[];
  info: [string, string][];
  base: [string, string][];                // hidden form entries (id, entity, intent …)
};
export type WordType = {
  key: string; singular: string; plural: string;
  roles: Role[];
  fields: () => Promise<WField[]>;
  slots: WSlot[];
  gallery?: { label: string; hint: string };
  load: (id: string | null) => Promise<Loaded | null>;
  list: (opts?: { q?: string; status?: string; page?: number }) => Promise<string[]>;
  save: (fd: FormData) => Promise<unknown>;
  listHref: string;
  editHref: (id: string) => string;
};

const ALL: Role[] = ["ADMIN", "MANAGER", "DATA_ENTRY"];
const s = (v: unknown) => (v == null ? "" : String(v));
const yes = (v: unknown) => (v ? "on" : "");
const when = (d?: Date | null) => (d ? d.toISOString().slice(0, 16).replace("T", " ") + " UTC" : "—");
const STATUS: Record<string, string> = { DRAFT: "Draft", REVIEW: "In review", PUBLISHED: "Published", ARCHIVED: "Archived", CLOSED: "Closed" };
const statusInfo = (row: any): [string, string][] => row?.status ? [["Status on the website", `${STATUS[row.status] ?? row.status} (change it in the admin)`]] : [];
const localInput = (d: Date | null | undefined) => (d ? new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "");

// ─────────────── projects ───────────────
const projectType: WordType = {
  key: "projects", singular: "Project", plural: "Projects", roles: ALL,
  listHref: "/admin/projects", editHref: (id) => `/admin/projects/${id}`,
  slots: [{ key: "cover", label: "Cover picture", hint: "The main picture of the project.", file: "cover", remove: "removeCover" }],
  gallery: { label: "Gallery pictures", hint: "Shown on the project page, in this order. Insert, delete, cut and paste pictures here to change the gallery." },
  fields: async () => {
    const [divisions, loose, clients] = await Promise.all([
      db.division.findMany({ orderBy: [{ sort: "asc" }, { nameEn: "asc" }], include: { categories: { orderBy: [{ sort: "asc" }, { nameEn: "asc" }] } } }),
      db.category.findMany({ where: { divisionId: null }, orderBy: { sort: "asc" } }),
      db.client.findMany({ orderBy: { nameEn: "asc" }, select: { id: true, nameEn: true } }),
    ]);
    const cats: [string, string][] = [["", "— none —"], ...divisions.flatMap((d) => d.categories.map((c) => [c.id, `${d.nameEn} › ${c.nameEn}`] as [string, string])), ...loose.map((c) => [c.id, c.nameEn] as [string, string])];
    const T = "Title and summary", D = "Details", V = "Visibility and SEO";
    return [
      { key: "titleEn", label: "Title (English)", kind: "line", required: true, section: T },
      { key: "titleAr", label: "Title (Arabic)", kind: "line", rtl: true, section: T },
      { key: "summaryEn", label: "Short summary (English)", kind: "multi", section: T },
      { key: "summaryAr", label: "Short summary (Arabic)", kind: "multi", rtl: true, section: T },
      { key: "slug", label: "URL name", kind: "line", hint: "Leave empty to generate from the English title.", section: T },
      { key: "descEn", label: "Description (English)", kind: "multi", section: D },
      { key: "descAr", label: "Description (Arabic)", kind: "multi", rtl: true, section: D },
      { key: "featuresEn", label: "Key features (English)", kind: "multi", section: D },
      { key: "featuresAr", label: "Key features (Arabic)", kind: "multi", rtl: true, section: D },
      { key: "locationEn", label: "Location (English)", kind: "line", section: D },
      { key: "locationAr", label: "Location (Arabic)", kind: "line", rtl: true, section: D },
      { key: "categoryId", label: "Category", kind: "choice", options: cats, section: D },
      { key: "clientId", label: "Client (from Clients list)", kind: "choice", options: [["", "— none —"], ...clients.map((c) => [c.id, c.nameEn] as [string, string])], section: D },
      { key: "clientNameRaw", label: "Client name as imported", kind: "line", hint: "Shown when no client is selected.", section: D },
      { key: "startDate", label: "Start date", kind: "date", hint: "YYYY-MM-DD", section: D },
      { key: "endDate", label: "End date (or expected completion)", kind: "date", hint: "YYYY-MM-DD", section: D },
      { key: "durationMonths", label: "Construction period (months)", kind: "int", hint: "Only when the dates are not known.", section: D },
      { key: "country", label: "Branch (Projects menu)", kind: "choice", options: [["KW", "Kuwait"], ["SA", "KSA (Saudi Arabia)"], ["OTHER", "Other (only under All projects)"]], section: D },
      { key: "projectStatus", label: "Project status", kind: "choice", options: [["COMPLETED", "Completed"], ["ONGOING", "Ongoing"]], section: D },
      { key: "contractValue", label: "Contract value", kind: "line", section: D },
      { key: "showContractValue", label: "Show contract value on the website", kind: "check", section: D },
      { key: "featured", label: "Featured on the homepage", kind: "check", section: V },
      { key: "verified", label: "Information verified by management", kind: "check", section: V },
      { key: "seoTitleEn", label: "SEO title (English)", kind: "line", section: V },
      { key: "seoTitleAr", label: "SEO title (Arabic)", kind: "line", rtl: true, section: V },
      { key: "seoDescEn", label: "SEO description (English)", kind: "multi", section: V },
      { key: "seoDescAr", label: "SEO description (Arabic)", kind: "multi", rtl: true, section: V },
    ];
  },
  load: async (id) => {
    const p = id ? await db.project.findUnique({ where: { id }, include: { images: { orderBy: { sort: "asc" } } } }) : null;
    if (id && !p) return null;
    return {
      id: p?.id ?? null, title: p?.titleEn ?? "New project", version: p?.updatedAt.toISOString() ?? "",
      values: {
        titleEn: s(p?.titleEn), titleAr: s(p?.titleAr), summaryEn: s(p?.summaryEn), summaryAr: s(p?.summaryAr), slug: s(p?.slug),
        descEn: s(p?.descEn), descAr: s(p?.descAr), featuresEn: s(p?.featuresEn), featuresAr: s(p?.featuresAr), locationEn: s(p?.locationEn), locationAr: s(p?.locationAr),
        categoryId: s(p?.categoryId), clientId: s(p?.clientId), clientNameRaw: s(p?.clientNameRaw), startDate: toDayInput(p?.startDate), endDate: toDayInput(p?.endDate),
        durationMonths: s(p?.durationMonths), country: p?.country ?? "KW", projectStatus: p?.projectStatus ?? "COMPLETED", contractValue: s(p?.contractValue),
        showContractValue: yes(p?.showContractValue), featured: yes(p?.featured), verified: yes(p?.verified),
        seoTitleEn: s(p?.seoTitleEn), seoTitleAr: s(p?.seoTitleAr), seoDescEn: s(p?.seoDescEn), seoDescAr: s(p?.seoDescAr),
      },
      images: { cover: p?.coverPath ?? null },
      gallery: (p?.images ?? []).map((im) => ({ id: im.id, path: im.path })),
      info: [...statusInfo(p), ...(p?.modelPath ? [["3D model", "Kept as it is (change it in the admin)"] as [string, string]] : []), ["Last changed", when(p?.updatedAt)]],
      base: [["id", p?.id ?? ""], ["intent", "save"]],
    };
  },
  list: async ({ q, status, page } = {}) => (await db.project.findMany({
    where: { ...(q ? { OR: [{ titleEn: { contains: q } }, { titleAr: { contains: q } }] } : {}), ...(status ? { status } : {}) },
    orderBy: { updatedAt: "desc" }, skip: ((page ?? 1) - 1) * 25, take: 25, select: { id: true },
  })).map((r) => r.id),
  save: saveProject,
};

// ─────────────── clients ───────────────
const clientType: WordType = {
  key: "clients", singular: "Client", plural: "Clients", roles: ALL,
  listHref: "/admin/clients", editHref: (id) => `/admin/clients/${id}`,
  slots: [{ key: "icon", label: "Client icon", hint: "Square logo or icon works best.", file: "icon", remove: "removeIcon" }],
  fields: async () => [
    { key: "nameEn", label: "Name (English)", kind: "line", required: true }, { key: "nameAr", label: "Name (Arabic)", kind: "line", rtl: true },
    { key: "descEn", label: "Description (English)", kind: "multi" }, { key: "descAr", label: "Description (Arabic)", kind: "multi", rtl: true },
    { key: "website", label: "Website", kind: "line" },
    { key: "showOnSite", label: "Show on the public Clients page", kind: "check" },
  ],
  load: async (id) => {
    const c = id ? await db.client.findUnique({ where: { id } }) : null;
    if (id && !c) return null;
    return {
      id: c?.id ?? null, title: c?.nameEn ?? "New client", version: c?.updatedAt.toISOString() ?? "",
      values: { nameEn: s(c?.nameEn), nameAr: s(c?.nameAr), descEn: s(c?.descEn), descAr: s(c?.descAr), website: s(c?.website), showOnSite: yes(c?.showOnSite) },
      images: { icon: c?.logoPath ?? null }, gallery: [],
      info: [...statusInfo(c), ["Last changed", when(c?.updatedAt)]],
      base: [["id", c?.id ?? ""], ["status", c?.status ?? "DRAFT"], ["intent", "save"]],
    };
  },
  list: async () => (await db.client.findMany({ orderBy: { nameEn: "asc" }, select: { id: true } })).map((r) => r.id),
  save: saveClient,
};

// ─────────────── vacancies ───────────────
const vacancyType: WordType = {
  key: "vacancies", singular: "Vacancy", plural: "Vacancies", roles: ALL,
  listHref: "/admin/vacancies", editHref: (id) => `/admin/vacancies/${id}`,
  slots: [],
  fields: async () => [
    { key: "titleEn", label: "Job title (English)", kind: "line", required: true }, { key: "titleAr", label: "Job title (Arabic)", kind: "line", rtl: true },
    { key: "department", label: "Department", kind: "line" },
    { key: "employment", label: "Employment type", kind: "choice", options: [["FULL_TIME", "Full time"], ["PART_TIME", "Part time"], ["CONTRACT", "Contract"]] },
    { key: "locationEn", label: "Location (English)", kind: "line" }, { key: "locationAr", label: "Location (Arabic)", kind: "line", rtl: true },
    { key: "descEn", label: "Description (English)", kind: "multi" }, { key: "descAr", label: "Description (Arabic)", kind: "multi", rtl: true },
    { key: "requirementsEn", label: "Requirements (English)", kind: "multi" }, { key: "requirementsAr", label: "Requirements (Arabic)", kind: "multi", rtl: true },
    { key: "howToApplyEn", label: "How to apply (English)", kind: "multi" }, { key: "howToApplyAr", label: "How to apply (Arabic)", kind: "multi", rtl: true },
    { key: "opensAt", label: "Applications open from", kind: "datetime", hint: "Kuwait time, YYYY-MM-DD HH:MM. Empty = as soon as it is published." },
    { key: "closesAt", label: "Applications close at", kind: "datetime", hint: "Kuwait time, YYYY-MM-DD HH:MM. Empty = stays open until closed by hand." },
    { key: "applicationsClosed", label: "Applications closed (manual)", kind: "check" },
  ],
  load: async (id) => {
    const v = id ? await db.vacancy.findUnique({ where: { id }, include: { questions: { orderBy: { sort: "asc" } } } }) : null;
    if (id && !v) return null;
    const questions = (v?.questions ?? []).map((q) => ({ id: q.id, labelEn: q.labelEn, labelAr: q.labelAr, type: q.type, optionsEn: q.optionsEn, optionsAr: q.optionsAr, required: q.required }));
    return {
      id: v?.id ?? null, title: v?.titleEn ?? "New vacancy", version: v?.updatedAt.toISOString() ?? "",
      values: {
        titleEn: s(v?.titleEn), titleAr: s(v?.titleAr), department: s(v?.department), employment: v?.employment ?? "FULL_TIME", locationEn: s(v?.locationEn), locationAr: s(v?.locationAr),
        descEn: s(v?.descEn), descAr: s(v?.descAr), requirementsEn: s(v?.requirementsEn), requirementsAr: s(v?.requirementsAr), howToApplyEn: s(v?.howToApplyEn), howToApplyAr: s(v?.howToApplyAr),
        opensAt: toKwInput(v?.opensAt), closesAt: toKwInput(v?.closesAt), applicationsClosed: yes(v?.applicationsClosed),
      },
      images: {}, gallery: [],
      info: [...statusInfo(v), ...(questions.length ? [["Extra application questions", `${questions.length}, kept as they are (edit them in the admin)`] as [string, string]] : []), ["Last changed", when(v?.updatedAt)]],
      base: [["id", v?.id ?? ""], ["intent", "save"], ["questions", JSON.stringify(questions)]],
    };
  },
  list: async () => (await db.vacancy.findMany({ orderBy: { createdAt: "desc" }, select: { id: true } })).map((r) => r.id),
  save: saveVacancy,
};

// ─────────────── divisions & categories (administrators only, like their page) ───────────────
const divisionType: WordType = {
  key: "divisions", singular: "Division", plural: "Divisions", roles: ["ADMIN"],
  listHref: "/admin/divisions", editHref: () => "/admin/divisions", slots: [],
  fields: async () => [
    { key: "nameEn", label: "Name (English)", kind: "line", required: true }, { key: "nameAr", label: "Name (Arabic)", kind: "line", rtl: true },
    { key: "descEn", label: "Description (English)", kind: "multi" }, { key: "descAr", label: "Description (Arabic)", kind: "multi", rtl: true },
    { key: "sort", label: "Display order (smaller first)", kind: "int" },
  ],
  load: async (id) => {
    const d = id ? await db.division.findUnique({ where: { id }, include: { categories: { orderBy: { sort: "asc" } } } }) : null;
    if (id && !d) return null;
    return {
      id: d?.id ?? null, title: d?.nameEn ?? "New division", version: "",
      values: { nameEn: s(d?.nameEn), nameAr: s(d?.nameAr), descEn: s(d?.descEn), descAr: s(d?.descAr), sort: s(d?.sort ?? 0) },
      images: {}, gallery: [],
      info: d ? [["Categories", d.categories.map((c) => c.nameEn).join(", ") || "none"]] : [],
      base: [["id", d?.id ?? ""]],
    };
  },
  list: async () => (await db.division.findMany({ orderBy: [{ sort: "asc" }, { nameEn: "asc" }], select: { id: true } })).map((r) => r.id),
  save: saveDivision,
};
const categoryType: WordType = {
  key: "categories", singular: "Category", plural: "Categories", roles: ["ADMIN"],
  listHref: "/admin/divisions", editHref: () => "/admin/divisions", slots: [],
  fields: async () => [
    { key: "nameEn", label: "Name (English)", kind: "line", required: true }, { key: "nameAr", label: "Name (Arabic)", kind: "line", rtl: true },
    { key: "divisionId", label: "Division", kind: "choice", options: [["", "No division"], ...(await db.division.findMany({ orderBy: [{ sort: "asc" }, { nameEn: "asc" }] })).map((d) => [d.id, d.nameEn] as [string, string])] },
    { key: "sort", label: "Display order (smaller first)", kind: "int" },
  ],
  load: async (id) => {
    const c = id ? await db.category.findUnique({ where: { id }, include: { _count: { select: { projects: true } } } }) : null;
    if (id && !c) return null;
    return {
      id: c?.id ?? null, title: c?.nameEn ?? "New category", version: "",
      values: { nameEn: s(c?.nameEn), nameAr: s(c?.nameAr), divisionId: s(c?.divisionId), sort: s(c?.sort ?? 0) },
      images: {}, gallery: [],
      info: c ? [["Projects in this category", String(c._count.projects)]] : [],
      base: [["id", c?.id ?? ""]],
    };
  },
  list: async () => (await db.category.findMany({ orderBy: [{ sort: "asc" }, { nameEn: "asc" }], select: { id: true } })).map((r) => r.id),
  save: saveCategory,
};

// ─────────────── everything edited through the generic content editor ───────────────
function entityType(ent: Entity): WordType {
  const table = () => (db as any)[ent.model];
  return {
    key: ent.key, singular: ent.singular.charAt(0).toUpperCase() + ent.singular.slice(1), plural: ent.plural, roles: ALL,
    listHref: `/admin/content/${ent.key}`, editHref: (id) => `/admin/content/${ent.key}/${id}`,
    slots: ent.fields.filter((f) => f.kind === "image").map((f) => ({ key: f.name, label: f.label, hint: f.hint, file: f.name, remove: `remove_${f.name}` })),
    gallery: ent.gallery ? { label: ent.gallery.label, hint: `${ent.gallery.hint} Insert, delete, cut and paste pictures here to change it.` } : undefined,
    fields: async () => {
      const needs = (k: string) => ent.fields.some((f) => f.dynamic === k);
      const divisions = needs("divisions") ? await db.division.findMany({ orderBy: [{ sort: "asc" }, { nameEn: "asc" }] }) : [];
      const groups = needs("subsidiaryGroups") ? await db.subsidiaryGroup.findMany({ orderBy: [{ sort: "asc" }, { nameEn: "asc" }] }) : [];
      return ent.fields.filter((f) => f.kind !== "image").map((f): WField => {
        const base = { key: f.name, label: f.label, rtl: f.rtl, required: f.required, hint: f.kind === "datetime" ? `YYYY-MM-DD HH:MM. ${f.hint ?? ""}`.trim() : f.hint };
        if (f.kind === "select") {
          const options: [string, string][] = f.dynamic === "divisions" ? [["", "— none —"], ...divisions.map((d) => [d.id, d.nameEn] as [string, string])]
            : f.dynamic === "subsidiaryGroups" ? [["", "— no group —"], ...groups.map((g) => [g.id, g.nameEn] as [string, string])]
            : f.options ?? [];
          return { ...base, kind: "choice", options };
        }
        const kind: WKind = f.kind === "textarea" ? "multi" : f.kind === "check" ? "check" : f.kind === "number" ? "int" : f.kind === "float" ? "float" : f.kind === "datetime" ? "datetime" : "line";
        return { ...base, kind };
      });
    },
    load: async (id) => {
      const row: any = id ? await table().findUnique({ where: { id } }) : null;
      if (id && !row) return null;
      const values: Record<string, string> = {}, images: Record<string, string | null> = {};
      for (const f of ent.fields) {
        const v = row?.[f.col ?? f.name];
        if (f.kind === "image") images[f.name] = v ?? null;
        else if (f.kind === "check") values[f.name] = yes(v);
        else if (f.kind === "datetime") values[f.name] = localInput(v);
        else if (f.kind === "select") values[f.name] = v ?? (f.nullable || f.dynamic ? "" : f.options?.[0][0] ?? "");
        else values[f.name] = s(v);
      }
      const gallery: any[] = ent.gallery && row ? await (db as any)[ent.gallery.model].findMany({ where: { [ent.gallery.fk]: row.id }, orderBy: { sort: "asc" } }) : [];
      return {
        id: row?.id ?? null, title: row?.[ent.titleField] ?? `New ${ent.singular}`, version: ent.hasUpdatedAt && row?.updatedAt ? row.updatedAt.toISOString() : "",
        values, images, gallery: gallery.map((g) => ({ id: g.id, path: g.path })),
        info: [...statusInfo(row), ...(ent.hasUpdatedAt && row ? [["Last changed", when(row.updatedAt)] as [string, string]] : [])],
        base: [["entity", ent.key], ["id", row?.id ?? ""], ["intent", "save"]],
      };
    },
    list: async () => (await table().findMany({ orderBy: ent.orderBy, select: { id: true } })).map((r: { id: string }) => r.id),
    save: saveEntity,
  };
}

export const WORD_TYPES: Record<string, WordType> = {
  projects: projectType,
  categories: categoryType,
  divisions: divisionType,
  clients: clientType,
  vacancies: vacancyType,
  ...Object.fromEntries(Object.values(ENTITIES).map((e) => [e.key, entityType(e)])),
};
