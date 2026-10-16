import { useEffect, useState } from "react";
import { getFile } from "./storage";

/** Resolves an IndexedDB file id into an object URL. Returns null if missing/unavailable. */
export function useFileUrl(id?: string) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!id) { setUrl(null); return; }
    let revoked = false; let obj: string | null = null;
    getFile(id).then((b) => {
      if (revoked || !b) { if (!b) setUrl(null); return; }
      obj = URL.createObjectURL(b); setUrl(obj);
    }).catch(() => setUrl(null));
    return () => { revoked = true; if (obj) URL.revokeObjectURL(obj); };
  }, [id]);
  return url;
}
