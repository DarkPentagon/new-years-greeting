import { useEffect, useRef } from "react";

interface FireworksBackgroundProps {
  enabled: boolean;
  burstKey?: number;
}

interface Point {
  x: number;
  y: number;
}

interface Star {
  x: number;
  y: number;
  radius: number;
  baseAlpha: number;
  speed: number;
  phase: number;
  gold: boolean;
}

interface Ember {
  x: number;
  y: number;
  radius: number;
  vy: number;
  swayAmp: number;
  swaySpeed: number;
  phase: number;
  alpha: number;
}

interface Rocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  color: string;
  trail: Point[];
  style: BurstStyle;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  size: number;
  color: string;
  gravity: number;
  drag: number;
  twinkle: boolean;
  trail: Point[];
}

interface Flash {
  x: number;
  y: number;
  radius: number;
  alpha: number;
  color: string;
}

type BurstStyle = "chrysanthemum" | "ring" | "willow";

const PALETTES = [
  ["#f7dfa4", "#e8c987", "#fff5d6"], // Champagne gold & warm ivory
  ["#f4d08c", "#f9b787", "#ffe9c7"], // Gold & soft rose amber
  ["#dbe9ff", "#9cc5ff", "#f7f3e9"], // Starlight blue & pearl
  ["#f2cf84", "#c8a256", "#ffffff"], // Classic gold shimmer
  ["#ffd9c9", "#f0c888", "#fff6eb"], // Peach champagne
];

const DESKTOP_MAX_PARTICLES = 380;
const MOBILE_MAX_PARTICLES = 180;

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export function FireworksBackground({ enabled, burstKey = 0 }: FireworksBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const triggerVolleyRef = useRef<(() => void) | null>(null);
  const prevBurstKeyRef = useRef(burstKey);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let rafId = 0;
    let lastTime = performance.now();
    let nextLaunchAt = lastTime + 550;
    let elapsed = 0;
    let hidden = document.hidden;

    const stars: Star[] = [];
    const embers: Ember[] = [];
    const rockets: Rocket[] = [];
    const particles: Particle[] = [];
    const flashes: Flash[] = [];
    const timeouts: number[] = [];

    function seedAmbient() {
      stars.length = 0;
      embers.length = 0;
      const starCount = Math.min(70, Math.max(32, Math.floor((width * height) / 18000)));
      for (let i = 0; i < starCount; i++) {
        stars.push({
          x: Math.random() * width,
          y: Math.random() * height * 0.85,
          radius: randomBetween(0.6, 1.7),
          baseAlpha: randomBetween(0.18, 0.58),
          speed: randomBetween(0.8, 2.2),
          phase: Math.random() * Math.PI * 2,
          gold: Math.random() < 0.35,
        });
      }
      const emberCount = Math.min(20, Math.max(10, Math.floor(width / 75)));
      for (let i = 0; i < emberCount; i++) {
        embers.push({
          x: Math.random() * width,
          y: Math.random() * height,
          radius: randomBetween(0.8, 2.1),
          vy: randomBetween(8, 20),
          swayAmp: randomBetween(6, 18),
          swaySpeed: randomBetween(0.4, 1.1),
          phase: Math.random() * Math.PI * 2,
          alpha: randomBetween(0.12, 0.36),
        });
      }
    }

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, width < 640 ? 1.5 : 2);
      canvas!.width = Math.floor(width * dpr);
      canvas!.height = Math.floor(height * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      seedAmbient();
    }

    function explode(x: number, y: number, style: BurstStyle) {
      const compact = width < 640;
      const maxParticles = compact ? MOBILE_MAX_PARTICLES : DESKTOP_MAX_PARTICLES;
      if (particles.length >= maxParticles) return;
      const palette = pick(PALETTES);

      flashes.push({
        x,
        y,
        radius: compact ? 64 : 102,
        alpha: 0.54,
        color: palette[0],
      });

      const available = maxParticles - particles.length;

      if (style === "ring") {
        const outerCount = Math.min(available, compact ? 28 : 48);
        const outerSpeed = compact ? randomBetween(120, 165) : randomBetween(155, 225);
        for (let i = 0; i < outerCount; i++) {
          const angle = (Math.PI * 2 * i) / outerCount + randomBetween(-0.04, 0.04);
          const speed = outerSpeed * randomBetween(0.94, 1.06);
          particles.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            alpha: 1,
            decay: randomBetween(0.48, 0.7),
            size: randomBetween(1.8, 2.7),
            color: palette[i % palette.length],
            gravity: 56,
            drag: 0.962,
            twinkle: i % 3 === 0,
            trail: [{ x, y }],
          });
        }
        const innerCount = Math.min(maxParticles - particles.length, compact ? 14 : 24);
        const innerSpeed = outerSpeed * 0.56;
        const innerColor = palette[2];
        for (let i = 0; i < innerCount; i++) {
          const angle = (Math.PI * 2 * i) / innerCount;
          particles.push({
            x,
            y,
            vx: Math.cos(angle) * innerSpeed,
            vy: Math.sin(angle) * innerSpeed,
            alpha: 1,
            decay: randomBetween(0.58, 0.82),
            size: randomBetween(1.5, 2.3),
            color: innerColor,
            gravity: 50,
            drag: 0.96,
            twinkle: true,
            trail: [{ x, y }],
          });
        }
        return;
      }

      if (style === "willow") {
        const count = Math.min(available, compact ? 32 : 56);
        const goldTone = PALETTES[0];
        for (let i = 0; i < count; i++) {
          const angle = randomBetween(0, Math.PI * 2);
          const speed = randomBetween(50, compact ? 150 : 210);
          particles.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            alpha: 1,
            decay: randomBetween(0.36, 0.54),
            size: randomBetween(1.6, 2.4),
            color: pick(goldTone),
            gravity: 76,
            drag: 0.952,
            twinkle: true,
            trail: [{ x, y }],
          });
        }
        return;
      }

      // Default: chrysanthemum
      const count = Math.min(available, compact ? 34 : 64);
      for (let i = 0; i < count; i++) {
        const angle = randomBetween(0, Math.PI * 2);
        const speed = randomBetween(65, compact ? 170 : 245);
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay: randomBetween(0.44, 0.72),
          size: randomBetween(1.7, 2.7),
          color: pick(palette),
          gravity: 64,
          drag: 0.96,
          twinkle: Math.random() < 0.45,
          trail: [{ x, y }],
        });
      }
    }

    function launchRocket(targetX?: number, targetY?: number) {
      const maxRockets = width < 640 ? 2 : 4;
      if (rockets.length >= maxRockets) return;
      const startX = targetX !== undefined
        ? Math.min(Math.max(targetX + randomBetween(-45, 45), width * 0.08), width * 0.92)
        : randomBetween(width * 0.12, width * 0.88);
      const goalX = targetX ?? Math.min(Math.max(startX + randomBetween(-65, 65), width * 0.1), width * 0.9);
      const goalY = targetY ?? randomBetween(height * 0.12, height * 0.44);
      const flightSeconds = randomBetween(0.68, 0.98);
      const gravity = 280;
      const vx = (goalX - startX) / flightSeconds;
      const vy = (goalY - (height + 12) - 0.5 * gravity * flightSeconds * flightSeconds) / flightSeconds;
      const styles: readonly BurstStyle[] = ["chrysanthemum", "ring", "willow"];

      rockets.push({
        x: startX,
        y: height + 12,
        vx,
        vy,
        targetY: goalY,
        color: pick(PALETTES)[0],
        trail: [{ x: startX, y: height + 12 }],
        style: pick(styles),
      });
    }

    function launchVolley() {
      const spots = width < 640 ? [0.3, 0.7] : [0.24, 0.52, 0.78];
      spots.forEach((ratio, index) => {
        const timer = window.setTimeout(() => {
          if (!hidden) {
            launchRocket(width * ratio + randomBetween(-30, 30), height * randomBetween(0.16, 0.34));
          }
        }, index * 240);
        timeouts.push(timer);
      });
    }

    function drawStaticStars() {
      ctx!.clearRect(0, 0, width, height);
      for (const star of stars) {
        ctx!.globalAlpha = star.baseAlpha * 0.8;
        ctx!.fillStyle = star.gold ? "#f2d694" : "#f5f7ff";
        ctx!.beginPath();
        ctx!.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
        ctx!.fill();
      }
      ctx!.globalAlpha = 1;
    }

    function step(now: number) {
      if (hidden) {
        rafId = 0;
        return;
      }

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;

      if (now >= nextLaunchAt) {
        launchRocket();
        const compact = width < 640;
        if (!compact && Math.random() < 0.25) {
          const t = window.setTimeout(() => {
            if (!hidden) launchRocket();
          }, randomBetween(220, 440));
          timeouts.push(t);
        }
        nextLaunchAt = now + (compact ? randomBetween(1700, 2700) : randomBetween(1200, 2200));
      }

      ctx!.clearRect(0, 0, width, height);

      // Twinkling background starfield
      for (const star of stars) {
        const wave = 0.5 + 0.5 * Math.sin(elapsed * star.speed + star.phase);
        ctx!.globalAlpha = star.baseAlpha * (0.45 + 0.55 * wave);
        ctx!.fillStyle = star.gold ? "#f2d694" : "#f5f7ff";
        ctx!.beginPath();
        ctx!.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
        ctx!.fill();
      }

      // Gently drifting golden embers
      ctx!.fillStyle = "#f0d494";
      for (const ember of embers) {
        ember.y -= ember.vy * dt;
        if (ember.y < -12) {
          ember.y = height + 12;
          ember.x = Math.random() * width;
        }
        const drawX = ember.x + Math.sin(elapsed * ember.swaySpeed + ember.phase) * ember.swayAmp;
        ctx!.globalAlpha = ember.alpha * (0.65 + 0.35 * Math.sin(elapsed * 2 + ember.phase));
        ctx!.beginPath();
        ctx!.arc(drawX, ember.y, ember.radius, 0, Math.PI * 2);
        ctx!.fill();
      }

      // Soft explosion flash halos
      ctx!.globalCompositeOperation = "lighter";
      for (let i = flashes.length - 1; i >= 0; i--) {
        const flash = flashes[i];
        flash.alpha -= dt * 1.65;
        if (flash.alpha <= 0) {
          flashes.splice(i, 1);
          continue;
        }
        const grad = ctx!.createRadialGradient(flash.x, flash.y, 0, flash.x, flash.y, flash.radius);
        grad.addColorStop(0, flash.color);
        grad.addColorStop(1, "rgba(232,201,135,0)");
        ctx!.globalAlpha = flash.alpha;
        ctx!.fillStyle = grad;
        ctx!.beginPath();
        ctx!.arc(flash.x, flash.y, flash.radius, 0, Math.PI * 2);
        ctx!.fill();
      }

      // Rising rockets
      const rocketGravity = 280;
      for (let i = rockets.length - 1; i >= 0; i--) {
        const rocket = rockets[i];
        rocket.vy += rocketGravity * dt;
        rocket.x += rocket.vx * dt;
        rocket.y += rocket.vy * dt;
        rocket.trail.push({ x: rocket.x, y: rocket.y });
        if (rocket.trail.length > 9) rocket.trail.shift();

        ctx!.strokeStyle = rocket.color;
        ctx!.lineCap = "round";
        for (let t = 1; t < rocket.trail.length; t++) {
          const progress = t / rocket.trail.length;
          ctx!.globalAlpha = progress * 0.72;
          ctx!.lineWidth = progress * 2.2;
          ctx!.beginPath();
          ctx!.moveTo(rocket.trail[t - 1].x, rocket.trail[t - 1].y);
          ctx!.lineTo(rocket.trail[t].x, rocket.trail[t].y);
          ctx!.stroke();
        }

        ctx!.globalAlpha = 0.95;
        ctx!.fillStyle = "#fff8e4";
        ctx!.beginPath();
        ctx!.arc(rocket.x, rocket.y, 2, 0, Math.PI * 2);
        ctx!.fill();

        if (rocket.vy >= -25 || rocket.y <= rocket.targetY) {
          explode(rocket.x, rocket.y, rocket.style);
          rockets.splice(i, 1);
        }
      }

      // Burst sparks with fading trails
      const dragScale = dt * 60;
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        const damping = Math.pow(p.drag, dragScale);
        p.vx *= damping;
        p.vy = p.vy * damping + p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.alpha -= p.decay * dt;

        if (p.alpha <= 0.02) {
          particles.splice(i, 1);
          continue;
        }

        p.trail.push({ x: p.x, y: p.y });
        if (p.trail.length > 6) p.trail.shift();

        const shimmer = p.twinkle ? 0.55 + 0.45 * Math.sin(elapsed * 28 + i) : 1;
        const alpha = Math.max(0, p.alpha * shimmer);

        ctx!.strokeStyle = p.color;
        ctx!.lineCap = "round";
        for (let t = 1; t < p.trail.length; t++) {
          const progress = t / p.trail.length;
          ctx!.globalAlpha = alpha * progress * 0.72;
          ctx!.lineWidth = p.size * progress * 0.95;
          ctx!.beginPath();
          ctx!.moveTo(p.trail[t - 1].x, p.trail[t - 1].y);
          ctx!.lineTo(p.trail[t].x, p.trail[t].y);
          ctx!.stroke();
        }

        ctx!.globalAlpha = alpha;
        ctx!.fillStyle = p.color;
        ctx!.beginPath();
        ctx!.arc(p.x, p.y, p.size * 0.72, 0, Math.PI * 2);
        ctx!.fill();
      }

      ctx!.globalCompositeOperation = "source-over";
      ctx!.globalAlpha = 1;

      rafId = window.requestAnimationFrame(step);
    }

    function onVisibilityChange() {
      hidden = document.hidden;
      if (!enabled) return;
      if (hidden) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        lastTime = performance.now();
        nextLaunchAt = lastTime + 400;
        if (!rafId) rafId = window.requestAnimationFrame(step);
      }
    }

    resize();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibilityChange);

    if (!enabled) {
      triggerVolleyRef.current = null;
      drawStaticStars();
    } else {
      triggerVolleyRef.current = launchVolley;
      // Kick off with a gentle opening volley so visitors immediately see the celebration
      launchVolley();
      rafId = window.requestAnimationFrame(step);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      for (const timer of timeouts) window.clearTimeout(timer);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      triggerVolleyRef.current = null;
    };
  }, [enabled]);

  useEffect(() => {
    if (burstKey !== prevBurstKeyRef.current) {
      prevBurstKeyRef.current = burstKey;
      if (enabled) triggerVolleyRef.current?.();
    }
  }, [burstKey, enabled]);

  return <canvas ref={canvasRef} className="fireworks-canvas" aria-hidden="true" />;
}
