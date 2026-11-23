export type Role = "ADMIN" | "MANAGER" | "DATA_ENTRY";
/** Old accounts (USER / EDITOR) keep working as management. */
export const roleOf = (r?: string | null): Role => (r === "ADMIN" ? "ADMIN" : r === "DATA_ENTRY" ? "DATA_ENTRY" : "MANAGER");
export const ROLE_LABEL: Record<Role, string> = { ADMIN: "Administrator", MANAGER: "Management", DATA_ENTRY: "Data entry" };
export const ROLE_HELP: Record<Role, string> = {
  ADMIN: "Manages everything: users, content, divisions and categories, logo.",
  MANAGER: "Adds and edits content directly, and approves the requests made by data entry.",
  DATA_ENTRY: "Every change, including new items, is sent as a request and goes live only after a manager approves it.",
};
