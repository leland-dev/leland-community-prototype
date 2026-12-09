import { useEffect, useRef } from "react";
import Orbs from "../lib/orb";

// The Leland thinking orb: a 3×3×3 dot cube that keeps turning and solving
// itself. A thin wrapper around the designer's canvas script (lib/orb.js).
// `size` is the canvas's width and height in px; `ink` is the dot colour.
// On mount it plays the script's own entrance (the dots spiral in from the
// centre, one after another), `delay` ms later; mount it again to replay.
export function LelandOrb({
  size = 120,
  ink = "#0f0f10",
  delay = 0,
  className = "",
}: {
  size?: number;
  ink?: string;
  delay?: number;
  className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!canvas.current) return;
    const el = canvas.current;
    const orb = Orbs.mount(el, { display: size, ink });
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // The script draws the finished orb until appear() is called, so keep the
    // canvas hidden while it waits out the delay.
    el.style.opacity = "0";
    const enter = window.setTimeout(() => {
      el.style.opacity = "1";
      if (!still) orb.appear();
    }, delay);
    // Rotating and solving is the "thinking" state, picked up once the dots
    // have landed. With reduced motion the orb just rests.
    const think = window.setTimeout(
      () => !still && orb.think(true),
      delay + 400,
    );
    return () => {
      window.clearTimeout(enter);
      window.clearTimeout(think);
      orb.destroy();
    };
  }, [size, ink, delay]);

  return (
    <canvas ref={canvas} aria-hidden className={`shrink-0 ${className}`} />
  );
}
