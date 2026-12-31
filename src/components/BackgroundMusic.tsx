import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";

const BACKGROUND_MUSIC_FILE =
  "🎆 Happy New Year 2027 Background Music Instrumental Music (No Vocals) ✨.mp3";
const BACKGROUND_MUSIC_URL = `${import.meta.env.BASE_URL}music/${encodeURIComponent(BACKGROUND_MUSIC_FILE)}`;
const DEFAULT_VOLUME = 0.5;

export function BackgroundMusic() {
  const [enabled, setEnabled] = useState(true);
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const enabledRef = useRef(enabled);

  useEffect(() => {
    enabledRef.current = enabled;
  }, [enabled]);

  useEffect(() => {
    const audio = new Audio(BACKGROUND_MUSIC_URL);
    audio.loop = true;
    audio.preload = "auto";
    audio.volume = DEFAULT_VOLUME;
    audioRef.current = audio;
    let disposed = false;

    async function tryStart(): Promise<boolean> {
      if (disposed || !enabledRef.current || document.hidden) return false;
      try {
        await audio.play();
        if (!disposed) setPlaying(enabledRef.current && !audio.paused);
        return !audio.paused;
      } catch {
        if (!disposed) setPlaying(false);
        return false;
      }
    }

    function onPlay() {
      if (!disposed) setPlaying(true);
    }

    function onPause() {
      if (!disposed) setPlaying(false);
    }

    // Attempt automatic playback on load.
    void tryStart();

    // If the browser blocks autoplay, start automatically on the user's first interaction.
    function onFirstGesture(event: Event) {
      if (disposed || !enabledRef.current || !audio.paused) return;
      const target = event.target;
      if (target instanceof Element && target.closest(".music-toggle")) return;
      void tryStart();
    }

    function onVisibilityChange() {
      if (document.hidden) {
        audio.pause();
        if (!disposed) setPlaying(false);
      } else if (enabledRef.current) {
        void tryStart();
      }
    }

    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    window.addEventListener("pointerdown", onFirstGesture, { passive: true });
    window.addEventListener("click", onFirstGesture);
    window.addEventListener("keydown", onFirstGesture);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      disposed = true;
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      window.removeEventListener("pointerdown", onFirstGesture);
      window.removeEventListener("click", onFirstGesture);
      window.removeEventListener("keydown", onFirstGesture);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      audioRef.current = null;
    };
  }, []);

  async function toggleMusic() {
    const audio = audioRef.current;
    if (!audio) return;
    if (enabled && playing) {
      enabledRef.current = false;
      setEnabled(false);
      audio.pause();
      setPlaying(false);
      return;
    }
    enabledRef.current = true;
    setEnabled(true);
    try {
      await audio.play();
      setPlaying(!audio.paused);
    } catch {
      setPlaying(false);
    }
  }

  const label = enabled ? (playing ? "Music on" : "Tap for music") : "Music off";

  return (
    <button
      type="button"
      className={enabled ? "effect-toggle music-toggle" : "effect-toggle music-toggle off"}
      aria-pressed={enabled && playing}
      aria-label={enabled && playing ? "Mute background music" : "Play background music"}
      onClick={() => void toggleMusic()}
    >
      {enabled ? <Volume2 size={12} /> : <VolumeX size={12} />}
      <span>{label}</span>
    </button>
  );
}
