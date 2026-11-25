import type { Role } from "@/lib/roles";

export type NavItem = { href: string; label: string; roles: Role[]; keywords?: string };

const ALL: Role[] = ["ADMIN", "MANAGER", "DATA_ENTRY"];
const MGR: Role[] = ["ADMIN", "MANAGER"];

/** The admin sidebar, in order. `keywords` only help the admin search find the right page. */
export const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Dashboard", roles: ALL, keywords: "overview start" },
  { href: "/admin/requests", label: "Approvals", roles: ALL, keywords: "requests pending approve review my requests" },
  { href: "/admin/home", label: "Home page", roles: ALL, keywords: "hero cover slideshow 3d model wording text vision mission about call to action" },
  { href: "/admin/branding", label: "Logo", roles: ["ADMIN"], keywords: "branding brand logo favicon dark light" },
  { href: "/admin/projects", label: "Projects", roles: ALL, keywords: "project gallery pictures photos cover featured" },
  { href: "/admin/divisions", label: "Divisions & categories", roles: ["ADMIN"], keywords: "sectors what we build division category" },
  { href: "/admin/clients", label: "Clients", roles: ALL, keywords: "client logos marquee customers" },
  { href: "/admin/content/milestones", label: "Our story", roles: ALL, keywords: "timeline milestones history years icons heritage" },
  { href: "/admin/content/subsidiaries", label: "Subsidiaries", roles: ALL, keywords: "group companies sister companies" },
  { href: "/admin/content/subsidiary-groups", label: "Subsidiary groups", roles: ALL, keywords: "investments sub companies headings" },
  { href: "/admin/content/figures", label: "Key figures", roles: ALL, keywords: "numbers stats statistics employees equipment years" },
  { href: "/admin/content/people", label: "People", roles: ALL, keywords: "leadership board chairman management executives team" },
  { href: "/admin/content/certifications", label: "Certifications", roles: ALL, keywords: "iso accreditation certificates" },
  { href: "/admin/content/locations", label: "Locations", roles: ALL, keywords: "offices address contact phone email footer map" },
  { href: "/admin/content/news", label: "News", roles: ALL, keywords: "articles posts announcements" },
  { href: "/admin/vacancies", label: "Vacancies", roles: ALL, keywords: "jobs careers join us openings" },
  { href: "/admin/applications", label: "Applications", roles: MGR, keywords: "cv candidates applicants job applications" },
  { href: "/admin/vendors", label: "Vendors", roles: MGR, keywords: "suppliers vendor registration" },
  { href: "/admin/messages", label: "Messages", roles: MGR, keywords: "contact form enquiries inbox" },
  { href: "/admin/activity", label: "Activity log", roles: MGR, keywords: "audit history changes who" },
  { href: "/admin/users", label: "Users", roles: ["ADMIN"], keywords: "accounts passwords roles access staff" },
];
