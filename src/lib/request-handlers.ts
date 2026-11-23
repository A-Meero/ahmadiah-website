import "server-only";
import { saveProject, duplicateProject, bulkProjects } from "@/app/admin/(panel)/projects/actions";
import { saveClient, bulkClients } from "@/app/admin/(panel)/clients/actions";
import { saveEntity, deleteEntity } from "@/app/admin/(panel)/content/[entity]/actions";
import { saveVacancy, quickVacancy } from "@/app/admin/(panel)/vacancies/actions";
import { saveHome } from "@/app/admin/(panel)/home/actions";

/** The actions an approved request is replayed through (same code as when a manager makes the change directly). */
export const HANDLERS: Record<string, (fd: FormData) => Promise<unknown>> = {
  "project.save": saveProject, "project.duplicate": duplicateProject, "project.bulk": bulkProjects,
  "client.save": saveClient, "client.bulk": bulkClients,
  "entity.save": saveEntity, "entity.delete": deleteEntity,
  "vacancy.save": saveVacancy, "vacancy.quick": quickVacancy,
  "home.save": saveHome,
};
