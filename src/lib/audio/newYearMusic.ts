// Gentle instrumental "Auld Lang Syne" (public domain) synthesized with the Web Audio API.
// Uses a soft celesta/music-box lead over warm rolling harp-pad chords — no external audio files needed.

const NOTE: Record<string, number> = {
  C3: 130.81,
  D3: 146.83,
  E3: 164.81,
  F3: 174.61,
  G3: 196.0,
  A3: 220.0,
  Bb3: 233.08,
  C4: 261.63,
  D4: 293.66,
  E4: 329.23,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  Bb4: 466.16,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
};

type MelodyEvent = readonly [note: keyof typeof NOTE, beats: number];
type ChordEvent = readonly [offsetBeats: number, notes: readonly (keyof typeof NOTE)[]];

// 68 BPM gives a calm, nostalgic New Year's Eve music-box feel.
const BEAT_SEC = 60 / 68;
const LOOP_BEATS = 64;

// Full 16-bar verse + chorus starting from the pickup beat (looped seamlessly).
const MELODY: readonly MelodyEvent[] = [
  // Pickup
  ["C4", 1],
  // Verse (bars 1-8)
  ["F4", 1.5], ["F4", 0.5], ["F4", 1], ["A4", 1],
  ["G4", 1.5], ["F4", 0.5], ["G4", 1], ["A4", 1],
  ["F4", 1.5], ["F4", 0.5], ["A4", 1], ["C5", 1],
  ["D5", 3], ["D5", 1],
  ["C5", 1.5], ["A4", 0.5], ["A4", 1], ["F4", 1],
  ["G4", 1.5], ["F4", 0.5], ["G4", 1], ["A4", 0.5], ["G4", 0.5],
  ["F4", 1.5], ["D4", 0.5], ["D4", 1], ["C4", 1],
  ["F4", 3], ["D5", 1],
  // Chorus (bars 9-16)
  ["C5", 1.5], ["A4", 0.5], ["A4", 1], ["F4", 1],
  ["G4", 1.5], ["F4", 0.5], ["G4", 1], ["D5", 1],
  ["C5", 1.5], ["A4", 0.5], ["A4", 1], ["C5", 1],
  ["D5", 3], ["F5", 1],
  ["C5", 1.5], ["A4", 0.5], ["A4", 1], ["F4", 1],
  ["G4", 1.5], ["F4", 0.5], ["G4", 1], ["A4", 0.5], ["G4", 0.5],
  ["F4", 1.5], ["D4", 0.5], ["D4", 1], ["C4", 1],
  ["F4", 3],
];

// Gentle rolling accompaniment aligned to melody beats (after 1-beat pickup).
const CHORDS: readonly ChordEvent[] = [
  // Verse
  [1, ["F3", "A3", "C4"]],
  [5, ["C3", "G3", "Bb3", "E4"]],
  [9, ["F3", "A3", "C4"]],
  [13, ["Bb3", "D4", "F4"]],
  [17, ["F3", "A3", "C4"]],
  [21, ["C3", "G3", "Bb3", "E4"]],
  [25, ["D3", "F3", "A3"]],
  [27, ["Bb3", "D4", "F4"]],
  [29, ["F3", "A3", "C4"]],
  // Chorus
  [33, ["F3", "A3", "C4"]],
  [37, ["C3", "G3", "Bb3", "E4"]],
  [41, ["F3", "A3", "C4"]],
  [45, ["Bb3", "D4", "F4"]],
  [49, ["F3", "A3", "C4"]],
  [53, ["C3", "G3", "Bb3", "E4"]],
  [57, ["D3", "F3", "A3"]],
  [59, ["Bb3", "D4", "F4"]],
  [61, ["F3", "A3", "C4"]],
];

export interface NewYearMusicController {
  start: () => Promise<boolean>;
  pause: () => void;
  dispose: () => void;
  isPlaying: () => boolean;
}

type AudioContextCtor = typeof AudioContext;

function getAudioContextCtor(): AudioContextCtor | null {
  if (typeof window === "undefined") return null;
  const win = window as Window & { AudioContext?: AudioContextCtor; webkitAudioContext?: AudioContextCtor };
  return win.AudioContext ?? win.webkitAudioContext ?? null;
}

export function createNewYearMusic(): NewYearMusicController {
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let filter: BiquadFilterNode | null = null;
  let timerId: number | null = null;
  let running = false;
  let desiredPlaying = false;
  let disposed = false;

  let melodyIndex = 0;
  let nextMelodyTime = 0;
  let chordIndex = 0;
  let loopStartTime = 0;

  function ensureGraph(): boolean {
    if (ctx && master && filter) return true;
    const Ctor = getAudioContextCtor();
    if (!Ctor) return false;
    ctx = new Ctor();
    filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 2100;
    filter.Q.value = 0.7;

    master = ctx.createGain();
    master.gain.value = 0.0001;

    filter.connect(master);
    master.connect(ctx.destination);
    return true;
  }

  function playLead(freq: number, startTime: number, durationSec: number) {
    if (!ctx || !filter) return;
    const endTime = startTime + Math.max(durationSec * 1.15, 0.35);

    // Warm fundamental (soft celesta tone)
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(0.28, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0008, endTime);
    osc.connect(gain);
    gain.connect(filter);
    osc.start(startTime);
    osc.stop(endTime + 0.04);

    // Delicate music-box overtone (quiet octave shimmer)
    const overtone = ctx.createOscillator();
    const overGain = ctx.createGain();
    overtone.type = "triangle";
    overtone.frequency.setValueAtTime(freq * 2, startTime);
    overGain.gain.setValueAtTime(0.0001, startTime);
    overGain.gain.linearRampToValueAtTime(0.045, startTime + 0.012);
    overGain.gain.exponentialRampToValueAtTime(0.0005, startTime + Math.min(durationSec * 0.75, 0.9));
    overtone.connect(overGain);
    overGain.connect(filter);
    overtone.start(startTime);
    overtone.stop(startTime + Math.min(durationSec * 0.8, 1.0));
  }

  function playChord(notes: readonly (keyof typeof NOTE)[], startTime: number) {
    if (!ctx || !filter) return;
    notes.forEach((name, idx) => {
      if (!ctx || !filter) return;
      const t = startTime + idx * 0.09;
      const end = t + BEAT_SEC * 3.4;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(NOTE[name], t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.075, t + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0006, end);
      osc.connect(gain);
      gain.connect(filter);
      osc.start(t);
      osc.stop(end + 0.05);
    });
  }

  function schedule() {
    if (!ctx || !running || ctx.state !== "running") return;
    const horizon = ctx.currentTime + 0.35;

    while (nextMelodyTime < horizon) {
      const [noteName, beats] = MELODY[melodyIndex];
      const dur = beats * BEAT_SEC;
      playLead(NOTE[noteName], nextMelodyTime, dur);
      nextMelodyTime += dur;
      melodyIndex += 1;
      if (melodyIndex >= MELODY.length) {
        melodyIndex = 0;
      }
    }

    while (chordIndex < CHORDS.length && loopStartTime + CHORDS[chordIndex][0] * BEAT_SEC < horizon) {
      const [offsetBeats, notes] = CHORDS[chordIndex];
      playChord(notes, loopStartTime + offsetBeats * BEAT_SEC);
      chordIndex += 1;
      if (chordIndex >= CHORDS.length) {
        chordIndex = 0;
        loopStartTime += LOOP_BEATS * BEAT_SEC;
      }
    }
  }

  function stopScheduler() {
    if (timerId !== null) {
      window.clearInterval(timerId);
      timerId = null;
    }
  }

  function beginPlayback() {
    if (disposed || running || !desiredPlaying || !ctx || !master || ctx.state !== "running") return;
    running = true;
    if (nextMelodyTime < ctx.currentTime) {
      nextMelodyTime = ctx.currentTime + 0.08;
      loopStartTime = nextMelodyTime;
      melodyIndex = 0;
      chordIndex = 0;
    }
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), ctx.currentTime);
    master.gain.linearRampToValueAtTime(0.32, ctx.currentTime + 0.6);
    schedule();
    stopScheduler();
    timerId = window.setInterval(schedule, 120);
  }

  async function start(): Promise<boolean> {
    if (disposed || !ensureGraph() || !ctx || !master) return false;
    desiredPlaying = true;
    if (ctx.state === "running") {
      beginPlayback();
      return true;
    }
    try {
      const resumePromise = ctx.resume();
      // In browsers that block autoplay, ctx.resume() may remain pending until a user gesture.
      const resolved = await Promise.race([
        resumePromise.then(() => true),
        new Promise<boolean>((resolve) => window.setTimeout(() => resolve(false), 180)),
      ]);
      if (!resolved) {
        void resumePromise
          .then(() => {
            if (desiredPlaying) beginPlayback();
          })
          .catch(() => {});
        return false;
      }
    } catch {
      return false;
    }
    const activeCtx: AudioContext = ctx;
    if (!desiredPlaying || activeCtx.state !== "running") return false;
    beginPlayback();
    return true;
  }

  function pause() {
    desiredPlaying = false;
    running = false;
    stopScheduler();
    if (!ctx || !master) return;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.25);
    if (ctx.state === "running") {
      const targetCtx = ctx;
      window.setTimeout(() => {
        if (!running && !disposed && targetCtx.state === "running") {
          void targetCtx.suspend().catch(() => {});
        }
      }, 280);
    }
  }

  function dispose() {
    disposed = true;
    running = false;
    stopScheduler();
    if (ctx) {
      void ctx.close().catch(() => {});
      ctx = null;
      master = null;
      filter = null;
    }
  }

  function isPlaying(): boolean {
    return running && ctx?.state === "running";
  }

  return { start, pause, dispose, isPlaying };
}
