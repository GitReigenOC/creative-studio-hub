import { useEffect, useRef } from "react";
import type { Clip } from "./types";

/** Keeps <video>/<audio> elements in step with the studio clock. */
export function useMediaSync(clips: Clip[], time: number, playing: boolean) {
  const refs = useRef(new Map<string, HTMLMediaElement>());
  useEffect(() => {
    for (const c of clips) {
      const el = refs.current.get(c.id);
      if (!el) continue;
      const active = time >= c.start && time < c.start + c.length;
      if (!active) { if (!el.paused) el.pause(); continue; }
      const local = time - c.start + c.offset;
      if (Math.abs(el.currentTime - local) > (playing ? 0.35 : 0.04)) el.currentTime = local;
      if (playing && el.paused) void el.play().catch(() => {});
      if (!playing && !el.paused) el.pause();
    }
  }, [clips, time, playing]);
  return (id: string) => (el: HTMLMediaElement | null) => {
    if (el) refs.current.set(id, el); else refs.current.delete(id);
  };
}

export function mediaDuration(src: string, kind: "video" | "audio") {
  return new Promise<number>((res) => {
    const el = document.createElement(kind);
    el.preload = "metadata";
    el.onloadedmetadata = () => res(Number.isFinite(el.duration) ? el.duration : 10);
    el.onerror = () => res(10);
    el.src = src;
  });
}
