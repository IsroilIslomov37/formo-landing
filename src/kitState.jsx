import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { CATALOG } from "./catalog.js";
import { FONTS } from "./kit360/render.js";

const DEFAULT_TEAM = CATALOG.some((c) => c.team.id === "fcb") ? "fcb" : (CATALOG[0]?.team.id ?? "uz");

const KitCtx = createContext(null);

/** Shared interactive kit configuration synchronized across Hero, Catalog slider, and Constructor */
export function KitProvider({ children }) {
  const [teamId, setTeamId] = useState(DEFAULT_TEAM);
  const [variant, setVariant] = useState("f");
  const [edition, setEdition] = useState("home"); // "home" | "away" | "third"
  const [name, setName] = useState("BEK");
  const [number, setNumber] = useState("10");
  const [fontId, setFontId] = useState(FONTS[0].id);
  const [size, setSize] = useState("L");
  const [shortsNumber, setShortsNumber] = useState(true);
  const [customLogo, setCustomLogo] = useState(null); // { name, url }
  const [quantity, setQuantity] = useState(1);

  const selectTeam = useCallback((id, nextVariant) => {
    setTeamId(id);
    if (nextVariant) {
      setVariant(nextVariant);
    } else {
      const entry = CATALOG.find((c) => c.team.id === id);
      if (entry && !entry.kits.some((k) => k.variant === variant)) {
        setVariant(entry.kits[0]?.variant ?? "f");
      }
    }
  }, [variant]);

  const value = useMemo(() => ({
    teamId, setTeamId, selectTeam,
    variant, setVariant,
    edition, setEdition,
    name, setName,
    number, setNumber,
    fontId, setFontId,
    size, setSize,
    shortsNumber, setShortsNumber,
    customLogo, setCustomLogo,
    quantity, setQuantity,
  }), [teamId, selectTeam, variant, edition, name, number, fontId, size, shortsNumber, customLogo, quantity]);

  return <KitCtx.Provider value={value}>{children}</KitCtx.Provider>;
}

export function useKit() {
  const ctx = useContext(KitCtx);
  if (!ctx) throw new Error("useKit must be used within KitProvider");
  return ctx;
}
