import type { SfxParams } from "./sfx";

export type TrackKind = "video" | "vfx" | "sfx" | "bgm";
export type TrackGroup = "Main" | "Layers" | "Audio";
export type Track = { id: string; name: string; kind: TrackKind; group: TrackGroup };

export type EffectKind =
  | "brightness" | "contrast" | "saturate" | "hue" | "blur" | "grayscale" | "sepia" | "invert"
  | "vignette" | "grain" | "tint" | "letterbox" | "text";
export type Effect = { id: string; kind: EffectKind; amount: number; text?: string; color?: string };

export type Clip = {
  id: string;
  trackId: string;
  label: string;
  start: number;
  length: number;
  /** seconds trimmed off the front of the media */
  offset: number;
  src?: string;
  mediaLength?: number;
  effects?: Effect[];
  sfx?: SfxParams;
};

export type DropPayload =
  | { kind: "sfx"; label: string; sfx: SfxParams; length: number }
  | { kind: "vfx"; label: string; effects: Effect[] };

export const MIME = { sfx: "application/x-studio-sfx", vfx: "application/x-studio-vfx", effect: "application/x-studio-effect", node: "application/x-studio-node" };
export const uid = () => crypto.randomUUID();
