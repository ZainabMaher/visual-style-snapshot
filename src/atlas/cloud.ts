import { supabase } from "@/integrations/supabase/client";
import { loadIndex, loadMap, parseMap, saveMap, setCurrentId } from "./storage";
import type { AtlasMap } from "./types";

export const SAVED_EVENT = "atlas:saved";

/** Upload one local map to the signed-in account (insert or update by its id). */
export async function uploadMap(map: AtlasMap, userId: string) {
  const { error } = await supabase.from("maps").upsert({ id: map.id, owner_id: userId, title: map.title, data: map as any });
  if (error) throw error;
}

/** Copies every map in this browser to the account. Local copies are never removed. */
export async function uploadAllLocal(userId: string) {
  let count = 0;
  for (const meta of loadIndex()) {
    const m = loadMap(meta.id);
    if (m) { await uploadMap(m, userId); count++; }
  }
  return count;
}

export async function listCloudMaps() {
  const { data, error } = await supabase.from("maps").select("id,title,updated_at").order("updated_at", { ascending: false });
  if (error) throw error;
  return data;
}

/** Downloads a cloud map into this browser and makes it the current map. */
export async function openCloudMap(id: string) {
  const { data, error } = await supabase.from("maps").select("data").eq("id", id).single();
  if (error) throw error;
  const map = parseMap(data.data);
  if (!map) throw new Error("invalid map");
  saveMap({ ...map, id });
  setCurrentId(id);
}

export async function deleteCloudMap(id: string) {
  const { error } = await supabase.from("maps").delete().eq("id", id);
  if (error) throw error;
}

/** While signed in, every local save is mirrored to the account (debounced). */
export function startCloudSync() {
  const timers = new Map<string, ReturnType<typeof setTimeout>>();
  const onSaved = (e: Event) => {
    const id = (e as CustomEvent<string>).detail;
    clearTimeout(timers.get(id));
    timers.set(id, setTimeout(async () => {
      const { data } = await supabase.auth.getSession();
      const uid = data.session?.user.id;
      const m = loadMap(id);
      if (uid && m) uploadMap(m, uid).catch((err) => console.warn("cloud sync failed", err));
    }, 1500));
  };
  window.addEventListener(SAVED_EVENT, onSaved);
  return () => { window.removeEventListener(SAVED_EVENT, onSaved); timers.forEach(clearTimeout); };
}
