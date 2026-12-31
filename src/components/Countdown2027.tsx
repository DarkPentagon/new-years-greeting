import { Sparkles } from "lucide-react";

export const NEW_YEAR_2027_UNLOCK_MS = Date.parse("2027-01-01T00:00:00+08:00");

export interface CountdownRemaining {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalMs: number;
  unlocked: boolean;
}

export function getNewYearCountdown(nowMs: number = Date.now()): CountdownRemaining {
  const totalMs = Math.max(0, NEW_YEAR_2027_UNLOCK_MS - nowMs);
  const unlocked = totalMs === 0;
  const totalSeconds = Math.ceil(totalMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds, totalMs, unlocked };
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

interface Countdown2027Props {
  remaining: CountdownRemaining;
}

export function Countdown2027({ remaining }: Countdown2027Props) {
  if (remaining.unlocked) {
    return (
      <div className="countdown countdown-celebration" role="status" aria-live="polite">
        <Sparkles size={16} aria-hidden="true" />
        <span>Happy New Year, 2027! Greetings are now unlocked.</span>
      </div>
    );
  }

  const isFinalMinute = remaining.totalMs <= 60_000;
  const units = [
    { label: "Days", value: pad2(remaining.days) },
    { label: "Hrs", value: pad2(remaining.hours) },
    { label: "Min", value: pad2(remaining.minutes) },
    { label: "Sec", value: pad2(remaining.seconds) },
  ];

  return (
    <div
      className={isFinalMinute ? "countdown countdown-final" : "countdown"}
      role="timer"
      aria-live="off"
      aria-label={`Countdown to 2027: ${remaining.days} days, ${remaining.hours} hours, ${remaining.minutes} minutes, ${remaining.seconds} seconds remaining`}
    >
      <div className="countdown-grid">
        {units.map((unit) => (
          <div className="countdown-tile" key={unit.label}>
            <span className="countdown-value">{unit.value}</span>
            <span className="countdown-label">{unit.label}</span>
          </div>
        ))}
      </div>
      <p className="countdown-tz">Unlocks at midnight · January 1, 2027 (PHT · UTC+8)</p>
    </div>
  );
}
