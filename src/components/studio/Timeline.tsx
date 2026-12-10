import { useRef } from "react";
import { Film, Sparkles, AudioWaveform, Music, Plus, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { MIME, type Clip, type DropPayload, type Track, type TrackGroup, type TrackKind } from "./types";

const ICON = { video: Film, vfx: Sparkles, sfx: AudioWaveform, bgm: Music };
const CLIP_BG: Record<TrackKind, string> = { video: "bg-clip-video", vfx: "bg-clip-vfx", sfx: "bg-clip-sfx", bgm: "bg-clip-bgm" };
const GROUP_ADD: Record<TrackGroup, { kind: TrackKind; label: string }[]> = {
  Main: [{ kind: "video", label: "Video track" }],
  Layers: [{ kind: "vfx", label: "VFX" }, { kind: "sfx", label: "SFX" }],
  Audio: [{ kind: "bgm", label: "BGM track" }],
};

type Props = {
  tracks: Track[]; clips: Clip[]; duration: number; time: number; selectedId: string | null;
  onSelect: (id: string | null) => void; onSeek: (t: number) => void; onChange: (c: Clip) => void;
  onDrop: (trackId: string, start: number, p: DropPayload) => void;
  onAddTrack: (kind: TrackKind, group: TrackGroup) => void;
  onAddToTrack: (track: Track) => void;
  onUpload: (track: Track, file: File) => void;
};

export function Timeline(p: Props) {
  const ruler = useRef<HTMLDivElement>(null);
  const seekFrom = (clientX: number) => {
    const r = ruler.current?.getBoundingClientRect();
    if (r) p.onSeek(Math.max(0, Math.min(p.duration, ((clientX - r.left) / r.width) * p.duration)));
  };
  const scrub = (e: React.PointerEvent) => {
    seekFrom(e.clientX);
    const move = (ev: PointerEvent) => seekFrom(ev.clientX);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", () => window.removeEventListener("pointermove", move), { once: true });
  };

  const drag = (e: React.PointerEvent, clip: Clip, mode: "move" | "l" | "r") => {
    e.stopPropagation();
    p.onSelect(clip.id);
    const lane = (e.currentTarget as HTMLElement).closest("[data-lane]");
    if (!lane) return;
    const w = lane.getBoundingClientRect().width, x0 = e.clientX, o = { ...clip }, dur = p.duration;
    const maxLen = (c: Clip) => (c.mediaLength !== undefined ? c.mediaLength - c.offset : Infinity);
    const move = (ev: PointerEvent) => {
      const dt = ((ev.clientX - x0) / w) * dur;
      const n = { ...o };
      if (mode === "move") n.start = Math.max(0, o.start + dt);
      if (mode === "r") n.length = Math.min(maxLen(o), Math.max(0.2, o.length + dt));
      if (mode === "l") {
        let d = Math.min(dt, o.length - 0.2);
        d = Math.max(d, -o.start);
        if (o.mediaLength !== undefined) d = Math.max(d, -o.offset);
        n.start = o.start + d; n.length = o.length - d; n.offset = o.offset + d;
      }
      p.onChange(n);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", () => window.removeEventListener("pointermove", move), { once: true });
  };

  const ticks = Array.from({ length: Math.floor(p.duration / 5) + 1 }, (_, i) => i * 5);
  const groups: TrackGroup[] = ["Main", "Layers", "Audio"];

  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      <div className="grid grid-cols-[180px_minmax(0,1fr)] border-b">
        <div className="px-3 py-1.5 font-mono text-xs text-muted-foreground">{p.time.toFixed(2)}s</div>
        <div ref={ruler} onPointerDown={scrub} className="relative h-7 cursor-ew-resize select-none border-l">
          {ticks.map((t) => (
            <span key={t} className="absolute top-0 h-full border-l border-border pl-1 font-mono text-[10px] text-muted-foreground" style={{ left: `${(t / p.duration) * 100}%` }}>{t}s</span>
          ))}
        </div>
      </div>
      <div className="relative">
        {groups.map((g) => (
          <div key={g}>
            <div className="flex items-center justify-between gap-2 border-b bg-muted/50 px-3 py-1">
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">{g === "Main" ? "Timeline" : g}</span>
              <div className="flex gap-1">
                {GROUP_ADD[g].map((a) => (
                  <Button key={a.kind} variant="ghost" size="sm" className="h-6 px-2 text-xs" onClick={() => p.onAddTrack(a.kind, g)}><Plus className="h-3 w-3" />{a.label}</Button>
                ))}
              </div>
            </div>
            {p.tracks.filter((t) => t.group === g).map((t) => {
              const Icon = ICON[t.kind];
              const media = t.kind === "video" || t.kind === "bgm";
              return (
                <div key={t.id} className="grid grid-cols-[180px_minmax(0,1fr)] border-b last:border-b-0">
                  <div className="flex items-center gap-2 px-3 py-2">
                    <Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    <span className="min-w-0 flex-1 truncate text-xs font-medium">{t.name}</span>
                    {media ? (
                      <label className="cursor-pointer rounded p-1 text-muted-foreground hover:bg-secondary hover:text-foreground" title={t.kind === "bgm" ? "Import MP3" : "Import video"}>
                        <Upload className="h-3.5 w-3.5" />
                        <input type="file" className="hidden" accept={t.kind === "bgm" ? "audio/*,.mp3" : "video/*"}
                          aria-label={`Import to ${t.name}`}
                          onChange={(e) => { const f = e.target.files?.[0]; if (f) p.onUpload(t, f); e.target.value = ""; }} />
                      </label>
                    ) : (
                      <button className="rounded p-1 text-muted-foreground hover:bg-secondary hover:text-foreground" title="Add block at playhead" aria-label={`Add block to ${t.name}`} onClick={() => p.onAddToTrack(t)}>
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <div data-lane className="relative h-11 border-l bg-panel/60"
                    onPointerDown={(e) => { if (e.target === e.currentTarget) { p.onSelect(null); scrub(e); } }}
                    onDragOver={(e) => { if ((t.kind === "sfx" || t.kind === "vfx") && e.dataTransfer.types.includes(MIME[t.kind])) e.preventDefault(); }}
                    onDrop={(e) => {
                      if (t.kind !== "sfx" && t.kind !== "vfx") return;
                      const raw = e.dataTransfer.getData(MIME[t.kind]);
                      if (!raw) return;
                      e.preventDefault();
                      const r = e.currentTarget.getBoundingClientRect();
                      p.onDrop(t.id, Math.max(0, ((e.clientX - r.left) / r.width) * p.duration), JSON.parse(raw) as DropPayload);
                    }}>
                    {p.clips.filter((c) => c.trackId === t.id).map((c) => (
                      <div key={c.id} onPointerDown={(e) => drag(e, c, "move")}
                        className={cn("group absolute top-1.5 bottom-1.5 cursor-grab select-none overflow-hidden rounded-md text-[11px] font-medium text-primary-foreground shadow-sm active:cursor-grabbing", CLIP_BG[t.kind], p.selectedId === c.id && "ring-2 ring-accent")}
                        style={{ left: `${(c.start / p.duration) * 100}%`, width: `${(c.length / p.duration) * 100}%` }}>
                        <span className="block truncate px-2.5 leading-8">{c.label}{c.effects ? ` · ${c.effects.length} fx` : ""}</span>
                        <div onPointerDown={(e) => drag(e, c, "l")} className="absolute inset-y-0 left-0 w-1.5 cursor-ew-resize bg-foreground/30 opacity-0 group-hover:opacity-100" />
                        <div onPointerDown={(e) => drag(e, c, "r")} className="absolute inset-y-0 right-0 w-1.5 cursor-ew-resize bg-foreground/30 opacity-0 group-hover:opacity-100" />
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
        <div className="pointer-events-none absolute inset-y-0 right-0 left-[180px]">
          <div className="absolute inset-y-0 w-0.5 bg-accent" style={{ left: `${(p.time / p.duration) * 100}%` }} />
        </div>
      </div>
    </div>
  );
}
