"use server";
import { gate } from "@/lib/requests";
import { redirect } from "next/navigation";
import { revalidatePath, revalidateTag } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { saveModel } from "@/lib/media";
import { str } from "@/components/admin/ui";
import { HOME_KEYS, TEXT_KEYS, type HomeText } from "@/lib/home-settings";

const put = (key: string, value: string) => db.siteSetting.upsert({ where: { key }, update: { value }, create: { key, value } });
const drop = (key: string) => db.siteSetting.deleteMany({ where: { key } });
const MAX_SLIDES = 12;

export async function saveHome(fd: FormData) {
  const user = await requireUser();
  await gate(user, "home.save", fd);

  // 1. hero mode
  const mode = str(fd, "mode") === "cover" ? "cover" : "model";

  // 2. hero projects: ticked ones, ordered by the small number next to each (ties keep the list order)
  const ticked = fd.getAll("hero").map(String);
  const valid = new Set((await db.project.findMany({ where: { id: { in: ticked } }, select: { id: true } })).map((r) => r.id));
  const ids = ticked
    .filter((id) => valid.has(id))
    .map((id, i) => ({ id, i, o: Number(str(fd, `order_${id}`)) || 1000 }))
    .sort((a, b) => a.o - b.o || a.i - b.i)
    .map((x) => x.id)
    .slice(0, MAX_SLIDES);

  // 3. text: only fields that were filled in are stored; empty means "use the default wording"
  const text: Record<string, Partial<HomeText>> = { en: {}, ar: {} };
  for (const l of ["en", "ar"]) for (const k of TEXT_KEYS) {
    const v = str(fd, `${l}_${k}`).slice(0, 2000);
    if (v) text[l][k] = v;
  }

  // 4. optional 3D model for the 3D hero
  let modelPath: string | null | undefined; // undefined = leave as it is
  let error = "";
  const model = fd.get("model");
  if (model instanceof File && model.size > 0) {
    try { modelPath = await saveModel(model, "hero"); } catch (e) { error = (e as Error).message; }
  } else if (fd.get("removeModel") === "on") modelPath = null;

  await put(HOME_KEYS.mode, mode);
  await put(HOME_KEYS.projects, JSON.stringify(ids));
  if (Object.keys(text.en).length || Object.keys(text.ar).length) await put(HOME_KEYS.text, JSON.stringify(text));
  else await drop(HOME_KEYS.text);
  if (typeof modelPath === "string") await put(HOME_KEYS.model, modelPath);
  else if (modelPath === null) await drop(HOME_KEYS.model);

  await audit(user.id, "updated", "home", "", `Home page: ${mode === "cover" ? `cover hero (${ids.length} project${ids.length === 1 ? "" : "s"})` : "3D model hero"}`);
  revalidateTag("home");
  revalidatePath("/", "layout");
  revalidatePath("/en"); revalidatePath("/ar");
  redirect(error ? `/admin/home?error=${encodeURIComponent(`Saved, but the 3D model was not uploaded: ${error}`)}` : "/admin/home?saved=1");
}
