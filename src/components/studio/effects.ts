import type { Effect, EffectKind } from "./types";

type Def = { label: string; group: "Objects" | "Filters" | "Effects"; min: number; max: number; def: number; unit: string; color?: string };
export const EFFECTS: Record<EffectKind, Def> = {
  text: { label: "Text", group: "Objects", min: 12, max: 120, def: 56, unit: "px", color: "#ffffff" },
  brightness: { label: "Brightness", group: "Filters", min: 0, max: 200, def: 120, unit: "%" },
  contrast: { label: "Contrast", group: "Filters", min: 0, max: 200, def: 130, unit: "%" },
  saturate: { label: "Saturation", group: "Filters", min: 0, max: 300, def: 160, unit: "%" },
  hue: { label: "Hue shift", group: "Filters", min: 0, max: 360, def: 90, unit: "°" },
  blur: { label: "Blur", group: "Filters", min: 0, max: 10, def: 2, unit: "px" },
  grayscale: { label: "Black & white", group: "Filters", min: 0, max: 100, def: 100, unit: "%" },
  sepia: { label: "Sepia", group: "Filters", min: 0, max: 100, def: 60, unit: "%" },
  invert: { label: "Invert", group: "Filters", min: 0, max: 100, def: 100, unit: "%" },
  tint: { label: "Color tint", group: "Effects", min: 0, max: 100, def: 35, unit: "%", color: "#ff6a00" },
  vignette: { label: "Vignette", group: "Effects", min: 0, max: 100, def: 60, unit: "%" },
  grain: { label: "Film grain", group: "Effects", min: 0, max: 100, def: 35, unit: "%" },
  letterbox: { label: "Letterbox", group: "Effects", min: 0, max: 30, def: 12, unit: "%" },
};

export function makeEffect(kind: EffectKind, id: string): Effect {
  const d = EFFECTS[kind];
  const e: Effect = { id, kind, amount: d.def };
  if (d.color) e.color = d.color;
  if (kind === "text") e.text = "Your title";
  return e;
}

export function cssFilter(effects: Effect[]): string {
  return effects
    .map((e) => {
      switch (e.kind) {
        case "brightness": return `brightness(${e.amount}%)`;
        case "contrast": return `contrast(${e.amount}%)`;
        case "saturate": return `saturate(${e.amount}%)`;
        case "hue": return `hue-rotate(${e.amount}deg)`;
        case "blur": return `blur(${e.amount}px)`;
        case "grayscale": return `grayscale(${e.amount}%)`;
        case "sepia": return `sepia(${e.amount}%)`;
        case "invert": return `invert(${e.amount}%)`;
        default: return "";
      }
    })
    .filter(Boolean)
    .join(" ");
}
