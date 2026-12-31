import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { createNewYearMusic, type NewYearMusicController } from "../lib/audio/newYearMusic";

export function BackgroundMusic() {
  const [enabled, setEnabled] = useState(true);
  const [playing, setPlaying] = useState(false);
  const controllerRef = useRef<NewYearMusicController | null>(null);
  const enabledRef = useRef(enabled);

  useEffect(() => {
    enabledRef.current = enabled;
  }, [enabled]);

  useEffect(() => {
    const controller = createNewYearMusic();
    controllerRef.current = controller;
    let disposed = false;

    async function tryStart() {
      if (disposed || !enabledRef.current || document.hidden) return;
      const started = await controller.start();
      if (!disposed) setPlaying(started && enabledRef.current);
    }

    // Attempt automatic playback on load.
    void tryStart();

    // If the browser blocks autoplay, start automatically on the user's first interaction.
    function onFirstGesture(event: Event) {
      if (disposed || !enabledRef.current || controller.isPlaying()) return;
      const target = event.target;
      if (target instanceof Element && target.closest(".music-toggle")) return;
      void tryStart();
    }

    function onVisibilityChange() {
      if (document.hidden) {
        controller.pause();
        if (!disposed) setPlaying(false);
      } else if (enabledRef.current) {
        void tryStart();
      }
    }

    window.addEventListener("pointerdown", onFirstGesture, { passive: true });
    window.addEventListener("click", onFirstGesture);
    window.addEventListener("keydown", onFirstGesture);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      disposed = true;
      window.removeEventListener("pointerdown", onFirstGesture);
      window.removeEventListener("click", onFirstGesture);
      window.removeEventListener("keydown", onFirstGesture);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      controller.dispose();
      controllerRef.current = null;
    };
  }, []);

  async function toggleMusic() {
    const controller = controllerRef.current;
    if (!controller) return;
    if (enabled && playing) {
      enabledRef.current = false;
      setEnabled(false);
      controller.pause();
      setPlaying(false);
      return;
    }
    enabledRef.current = true;
    setEnabled(true);
    const started = await controller.start();
    setPlaying(started);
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
