import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Play, Pause, SkipBack, Trash2, Sparkles, AudioWaveform, Puzzle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Monitor } from "@/components/studio/Monitor";
import { Timeline } from "@/components/studio/Timeline";
import { FlowDiagram } from "@/components/studio/FlowDiagram";
import { SfxDesigner } from "@/components/studio/SfxDesigner";
import { Integrations } from "@/components/studio/Integrations";
import { cachedSfx, playBuffer, type SfxParams } from "@/components/studio/sfx";
import { mediaDuration, useMediaSync } from "@/components/studio/media";
import { uid, type Clip, type DropPayload, type Effect, type Track, type TrackGroup, type TrackKind } from "@/components/studio/types";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Studio — Video & SFX Editor" },
      { name: "description", content: "Layer video, VFX, sound effects and background music on one timeline." },
      { property: "og:title", content: "Studio — Video & SFX Editor" },
      { property: "og:description", content: "Layer video, VFX, sound effects and background music on one timeline." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const INITIAL_TRACKS: Track[] = [
  { id: "main", name: "Timeline", kind: "video", group: "Main" },
  { id: "secondary", name: "Secondary", kind: "video", group: "Main" },
  { id: "vfx1", name: "VFX 1", kind: "vfx", group: "Layers" },
  { id: "sfx1", name: "SFX 1", kind: "sfx", group: "Layers" },
  { id: "bgm1", name: "BGM", kind: "bgm", group: "Audio" },
];
const DEFAULT_SFX: SfxParams = { pitch: 440, decay: 0.5, sweep: 0, volume: 0.7, wave: "square", noise: false, echo: false };
const TRACK_NAMES: Record<TrackKind, string> = { video: "Video", vfx: "VFX", sfx: "SFX", bgm: "BGM" };
type Tab = "vfx" | "sfx" | "integrations";

function Index() {
  const [tracks, setTracks] = useState(INITIAL_TRACKS);
  const [clips, setClips] = useState<Clip[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [tab, setTab] = useState<Tab>("vfx");
  const [vfxDraft, setVfxDraft] = useState<Effect[]>([]);
  const [sfxDraft, setSfxDraft] = useState(DEFAULT_SFX);
  const [sfxName, setSfxName] = useState("My sound");
  const [enabled, setEnabled] = useState<Set<string>>(new Set());

  const trackOf = (c: Clip) => tracks.find((t) => t.id === c.trackId);
  const selected = clips.find((c) => c.id === selectedId) ?? null;
  const selKind = selected ? trackOf(selected)?.kind : undefined;
  const end = clips.reduce((m, c) => Math.max(m, c.start + c.length), 0);
  const duration = Math.max(30, Math.ceil((end + 5) / 10) * 10);

  // Clock
  const timeRef = useRef(0);
  timeRef.current = time;
  const clipsRef = useRef(clips);
  clipsRef.current = clips;
  const kindRef = useRef(new Map<string, TrackKind>());
  kindRef.current = new Map(tracks.map((t) => [t.id, t.kind]));
  useEffect(() => {
    if (!playing) return;
    let raf = 0, last = performance.now();
    const tick = (now: number) => {
      const prev = timeRef.current, next = prev + (now - last) / 1000;
      last = now;
      for (const c of clipsRef.current) {
        if (c.sfx && kindRef.current.get(c.trackId) === "sfx" && c.start > prev && c.start <= next) {
          const len = c.length;
          void cachedSfx(c.sfx).then((b) => playBuffer(b, c.offset, len));
        }
      }
      if (next >= duration) { setTime(duration); setPlaying(false); return; }
      setTime(next);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, duration]);

  const videoClips = clips.filter((c) => trackOf(c)?.kind === "video");
  const bgmClips = clips.filter((c) => trackOf(c)?.kind === "bgm");
  const bindAudio = useMediaSync(bgmClips, time, playing);
  const mainTrackId = tracks.find((t) => t.kind === "video")?.id;

  const activeFx = useMemo(() => {
    const order = tracks.filter((t) => t.kind === "vfx").map((t) => t.id);
    const live = clips
      .filter((c) => c.effects && order.includes(c.trackId) && time >= c.start && time < c.start + c.length)
      .sort((a, b) => order.indexOf(a.trackId) - order.indexOf(b.trackId))
      .flatMap((c) => c.effects ?? []);
    return tab === "vfx" && selKind !== "vfx" ? [...live, ...vfxDraft] : live;
  }, [clips, tracks, time, tab, selKind, vfxDraft]);

  const patchClip = (c: Clip) => setClips((cs) => cs.map((x) => (x.id === c.id ? c : x)));
  const addClip = (c: Clip) => { setClips((cs) => [...cs, c]); setSelectedId(c.id); };

  const drop = (trackId: string, start: number, p: DropPayload) => {
    if (p.kind === "sfx") addClip({ id: uid(), trackId, label: p.label, start, length: Math.max(0.2, p.length), offset: 0, sfx: p.sfx, mediaLength: p.length });
    else addClip({ id: uid(), trackId, label: p.label, start, length: 4, offset: 0, effects: p.effects.map((e) => ({ ...e, id: uid() })) });
  };
  const firstTrack = (k: TrackKind) => tracks.find((t) => t.kind === k);
  const addVfxAtPlayhead = (track = firstTrack("vfx")) => {
    if (track) drop(track.id, time, { kind: "vfx", label: "VFX", effects: vfxDraft });
  };
  const addSfxAtPlayhead = async (track = firstTrack("sfx")) => {
    if (!track) return;
    const b = await cachedSfx(sfxDraft);
    drop(track.id, time, { kind: "sfx", label: sfxName, sfx: sfxDraft, length: b.duration });
  };
  const upload = async (track: Track, file: File) => {
    const src = URL.createObjectURL(file);
    const len = await mediaDuration(src, track.kind === "bgm" ? "audio" : "video");
    const start = clips.filter((c) => c.trackId === track.id).reduce((m, c) => Math.max(m, c.start + c.length), 0);
    addClip({ id: uid(), trackId: track.id, label: file.name.replace(/\.[^.]+$/, ""), start, length: len, offset: 0, src, mediaLength: len });
  };
  const addTrack = (kind: TrackKind, group: TrackGroup) => setTracks((ts) => {
    const n = ts.filter((t) => t.kind === kind).length + 1;
    const t: Track = { id: uid(), name: `${TRACK_NAMES[kind]} ${n}`, kind, group };
    const lastIdx = ts.map((x) => x.group).lastIndexOf(group);
    const next = [...ts];
    next.splice(lastIdx + 1, 0, t);
    return next;
  });
  const remove = () => { if (selected) { setClips((cs) => cs.filter((c) => c.id !== selected.id)); setSelectedId(null); } };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (e.key === " ") { e.preventDefault(); setPlaying((p) => !p); }
      if ((e.key === "Delete" || e.key === "Backspace") && selectedId) { setClips((cs) => cs.filter((c) => c.id !== selectedId)); setSelectedId(null); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedId]);

  // When a block is selected, its designer edits it directly.
  const selectClip = (id: string | null) => {
    setSelectedId(id);
    const c = clips.find((x) => x.id === id);
    const k = c ? trackOf(c)?.kind : undefined;
    if (k === "vfx") setTab("vfx");
    if (k === "sfx") setTab("sfx");
  };
  const flowEffects = selKind === "vfx" && selected?.effects ? selected.effects : vfxDraft;
  const setFlow = (e: Effect[]) => (selKind === "vfx" && selected ? patchClip({ ...selected, effects: e }) : setVfxDraft(e));
  const sfxParams = selKind === "sfx" && selected?.sfx ? selected.sfx : sfxDraft;
  const setSfx = async (p: SfxParams) => {
    if (selKind === "sfx" && selected) {
      const b = await cachedSfx(p);
      patchClip({ ...selected, sfx: p, mediaLength: b.duration, length: Math.min(selected.length, b.duration - selected.offset) > 0.2 ? Math.min(selected.length, b.duration - selected.offset) : b.duration, ...(b.duration - selected.offset < 0.2 ? { offset: 0 } : {}) });
    } else setSfxDraft(p);
  };
  const sfxLabel = selKind === "sfx" && selected ? selected.label : sfxName;
  const setSfxLabel = (n: string) => (selKind === "sfx" && selected ? patchClip({ ...selected, label: n }) : setSfxName(n));

  const tabs: { id: Tab; label: string; icon: typeof Sparkles }[] = [
    { id: "vfx", label: "VFX flow", icon: Sparkles },
    { id: "sfx", label: "SFX design", icon: AudioWaveform },
    { id: "integrations", label: "Integrations", icon: Puzzle },
  ];

  return (
    <div className="min-h-screen bg-background font-sans">
      <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2.5">
          <h1 className="font-display text-lg tracking-[0.25em] text-primary">STUDIO</h1>
          <p className="hidden text-xs text-muted-foreground sm:block">Space to play · Delete removes the selected block · drag edges to trim</p>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-4 px-4 py-5">
        <div className="grid gap-4 md:grid-cols-2">
          <Monitor label="Source" clips={videoClips} mainTrackId={mainTrackId} time={time} playing={playing} effects={[]} muted />
          <Monitor label="Program" clips={videoClips} mainTrackId={mainTrackId} time={time} playing={playing} effects={activeFx} muted={false} />
        </div>
        {bgmClips.map((c) => <audio key={c.id} ref={bindAudio(c.id)} src={c.src} />)}

        <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-card px-3 py-2">
          <Button size="icon" variant="ghost" onClick={() => setTime(0)} aria-label="Back to start"><SkipBack /></Button>
          <Button size="icon" onClick={() => { if (time >= duration) setTime(0); setPlaying(!playing); }} aria-label={playing ? "Pause" : "Play"}>{playing ? <Pause /> : <Play />}</Button>
          <span className="font-mono text-sm">{time.toFixed(2)}<span className="text-muted-foreground"> / {duration}s</span></span>
          <div className="ml-auto flex min-w-0 items-center gap-2">
            {selected ? (
              <>
                <input value={selected.label} onChange={(e) => patchClip({ ...selected, label: e.target.value })} aria-label="Block name" className="w-36 rounded border bg-background px-2 py-1 text-xs" />
                <span className="hidden font-mono text-xs text-muted-foreground sm:inline">{selected.start.toFixed(2)}s → {(selected.start + selected.length).toFixed(2)}s</span>
                <Button size="sm" variant="ghost" onClick={remove} className="text-destructive"><Trash2 /> Delete</Button>
              </>
            ) : <span className="text-xs text-muted-foreground">Select a block to edit it</span>}
          </div>
        </div>

        <Timeline tracks={tracks} clips={clips} duration={duration} time={time} selectedId={selectedId}
          onSelect={selectClip} onSeek={setTime} onChange={patchClip} onDrop={drop} onAddTrack={addTrack}
          onAddToTrack={(t) => (t.kind === "vfx" ? addVfxAtPlayhead(t) : void addSfxAtPlayhead(t))}
          onUpload={(t, f) => void upload(t, f)} />

        <div>
          <div className="mb-3 flex gap-1 border-b">
            {tabs.map(({ id, label, icon: Icon }) => (
              <button key={id} onClick={() => setTab(id)}
                className={cn("-mb-px flex items-center gap-2 border-b-2 px-4 py-2 text-sm transition-colors", tab === id ? "border-accent text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>
                <Icon className="h-4 w-4" /> {label}
              </button>
            ))}
          </div>
          {tab === "vfx" && <FlowDiagram effects={flowEffects} onChange={setFlow} target={selKind === "vfx" && selected ? selected.label : "New effect (preview)"} onAddAtPlayhead={() => addVfxAtPlayhead()} />}
          {tab === "sfx" && <SfxDesigner params={sfxParams} onChange={(p) => void setSfx(p)} name={sfxLabel} onName={setSfxLabel} target={selKind === "sfx" && selected ? selected.label : "New sound"} onAddAtPlayhead={() => void addSfxAtPlayhead()} />}
          {tab === "integrations" && <Integrations enabled={enabled} onToggle={(n) => setEnabled((s) => { const x = new Set(s); if (x.has(n)) x.delete(n); else x.add(n); return x; })} />}
        </div>
      </main>
    </div>
  );
}
