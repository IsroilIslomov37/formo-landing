import { useEffect, useState } from "react";
import { api } from "./api.js";

// Formo bazasidagi jonli qoldiq: catalog.json build paytidagi nusxa, sotuvda tugagan o'lcham esa shu orada o'zgarishi
// mumkin. Klub bo'yicha bir marta olinadi (sahifa davomida keshlanadi); API ochilmasa — catalog.json qiymatlari qoladi.
const cache = new Map();

function load(clubId) {
  if (!cache.has(clubId)) {
    cache.set(clubId, api(`/catalog/clubs/${clubId}`, { method: "GET" }).catch(() => {
      cache.delete(clubId);
      return null;
    }));
  }
  return cache.get(clubId);
}

/** Tanlangan formaning o'lchamlari [{ size, price, available }] — jonli ma'lumot kelguncha `fallback` */
export function useLiveSizes(clubId, kitId, fallback) {
  const [live, setLive] = useState(null);
  useEffect(() => {
    let off = false;
    setLive(null);
    if (!clubId) return;
    load(clubId).then((club) => {
      const kit = club?.kits?.find((k) => k.id === kitId);
      if (off || !kit) return;
      setLive(kit.sizes.map((s) => ({ size: s.size, price: s.price, available: Boolean(s.available && !s.soldOut && !kit.soldOut) })));
    });
    return () => { off = true; };
  }, [clubId, kitId]);
  return live ?? fallback;
}
