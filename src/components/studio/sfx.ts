export type SfxParams = {
  pitch: number; // Hz
  decay: number; // seconds
  sweep: number; // -1..1 pitch slide
  volume: number; // 0..1
  wave: OscillatorType;
  noise: boolean;
  echo: boolean;
};

/** Renders the sound to samples so it can be drawn and played. */
export async function renderSfx(p: SfxParams): Promise<AudioBuffer> {
  const rate = 44100;
  const len = Math.max(1, Math.floor(rate * (p.decay + (p.echo ? 0.6 : 0))));
  const ctx = new OfflineAudioContext(1, len, rate);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(p.volume, 0);
  gain.gain.exponentialRampToValueAtTime(0.0001, p.decay);
  let out: AudioNode = gain;
  if (p.echo) {
    const delay = ctx.createDelay();
    delay.delayTime.value = 0.15;
    const fb = ctx.createGain();
    fb.gain.value = 0.4;
    gain.connect(delay);
    delay.connect(fb);
    fb.connect(delay);
    delay.connect(ctx.destination);
  }
  out.connect(ctx.destination);
  if (p.noise) {
    const buf = ctx.createBuffer(1, len, rate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.frequency.value = p.pitch * 4;
    src.connect(f);
    f.connect(gain);
    src.start();
  } else {
    const osc = ctx.createOscillator();
    osc.type = p.wave;
    osc.frequency.setValueAtTime(p.pitch, 0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, p.pitch * (1 + p.sweep)), p.decay);
    osc.connect(gain);
    osc.start();
  }
  out = gain;
  return ctx.startRendering();
}

let live: AudioContext | null = null;
export function playBuffer(b: AudioBuffer) {
  live ??= new AudioContext();
  const s = live.createBufferSource();
  s.buffer = b;
  s.connect(live.destination);
  s.start();
}
