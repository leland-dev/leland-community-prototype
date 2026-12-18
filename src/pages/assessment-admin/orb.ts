// The thinking orb (Michael's "Leland chat interface" system, Nov 23): a
// living 3×3×3 dot cube on a canvas, ported from his prototype's orb.js.
// - At rest it is seven dots, flat and still: the cube seen corner-on (the
//   hexagon lattice).
// - While it thinks it turns like a Rubik's cube: one slice at a time, the
//   moving slice in sky blue, and the whole cube turns slowly about its
//   vertical axis as it works (his orb.js, in the guide and the prototype:
//   Nov 24 audit; the guide's prose says it never spins, his code does, and
//   the prototype's motion is the one we match). Any of the three slices on an
//   axis can turn; the middle one holds no dot, so its turn is a beat of rest.
// - It never travels: it vanishes and reappears beside the line being spoken
//   (app.ts moves one canvas; `vanish` then `appear`).
// - It can morph into a dot-matrix glyph (an arrow on hover, a check).
// - On photos it's white and never turns blue (`ink: '#ffffff'`).
// - prefers-reduced-motion: no slice turns, no swirl in or out; it shows the
//   rest pose (thinking reads from the shimmer line beside it instead).
// The loop sleeps whenever nothing moves, so a still orb costs nothing.

type Vec = [number, number, number];
type Pt = [number, number, number, number, number, number?];

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const ease = (x: number) =>
  x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const hex = (h: string): [number, number, number] => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const ISO_X = Math.atan(1 / Math.SQRT2);
const ISO_Y = Math.PI / 4;
const OTH: [number, number][] = [
  [1, 2],
  [2, 0],
  [0, 1],
];
const SKY: [number, number, number] = [128, 172, 237];

/** Eight-dot glyphs on a 5×5 grid (col, row). */
const GLYPHS: Record<string, [number, number][]> = {
  down: [
    [2, 0],
    [2, 1.3],
    [2, 2.6],
    [2, 4],
    [0.7, 2.7],
    [3.3, 2.7],
    [1.35, 3.35],
    [2.65, 3.35],
  ],
  up: [
    [2, 4],
    [2, 2.7],
    [2, 1.4],
    [2, 0],
    [0.7, 1.3],
    [3.3, 1.3],
    [1.35, 0.65],
    [2.65, 0.65],
  ],
  right: [
    [0, 2],
    [1.3, 2],
    [2.6, 2],
    [4, 2],
    [2.7, 0.7],
    [2.7, 3.3],
    [3.35, 1.35],
    [3.35, 2.65],
  ],
  left: [
    [4, 2],
    [2.7, 2],
    [1.4, 2],
    [0, 2],
    [1.3, 0.7],
    [1.3, 3.3],
    [0.65, 1.35],
    [0.65, 2.65],
  ],
  check: [
    [0, 2],
    [1, 3],
    [2, 4],
    [2.75, 3.05],
    [3.5, 2.1],
    [4.25, 1.15],
    [5, 0.2],
    [2, 4],
  ],
  plus: [
    [2, 0],
    [2, 1],
    [2, 3],
    [2, 4],
    [0, 2],
    [1, 2],
    [3, 2],
    [4, 2],
  ],
};
export type OrbGlyph = keyof typeof GLYPHS;

interface Pose {
  rx: number;
  ry: number;
  spin: number;
  sphere: number;
  rate: number;
}
const POSES: Record<string, Pose> = {
  breathing: { rx: ISO_X, ry: ISO_Y, spin: 0, sphere: 0, rate: 0.45 },
  listening: { rx: ISO_X, ry: ISO_Y, spin: 0, sphere: 0, rate: 0.35 },
  connecting: { rx: ISO_X, ry: ISO_Y, spin: 0.2, sphere: 0, rate: 0.7 },
  solving: { rx: ISO_X, ry: ISO_Y, spin: 0, sphere: 0, rate: 1.6 },
  working: { rx: ISO_X, ry: ISO_Y, spin: 0.12, sphere: 0, rate: 1.3 },
  weaving: { rx: ISO_X, ry: ISO_Y, spin: 0.5, sphere: 0.45, rate: 1.2 },
  /** The section screen's pose (his `celebrate`): the cube breathes in and out of a sphere (sphere < 0 oscillates). */
  shaping: { rx: ISO_X, ry: ISO_Y, spin: 0.25, sphere: -1, rate: 0.9 },
};
export type OrbState = keyof typeof POSES;

export interface OrbHandle {
  set(state: OrbState): void;
  /** Swirl in (or, with `now`, show at rest at once: a skipped intro). */
  appear(now?: boolean): void;
  vanish(): void;
  think(on: boolean): void;
  /** Working without thinking (his `busy`): slow slice turns at the pose's rate, 0.7 s each. */
  busy(on: boolean): void;
  glyph(name: OrbGlyph | null): void;
  pulse(): void;
  destroy(): void;
  readonly canvas: HTMLCanvasElement;
}

export interface OrbOptions {
  /** CSS pixels the canvas takes (24–64 in the interface; bigger on the cover and the intro). */
  display?: number;
  state?: OrbState;
  /** The dots' color; white on photos (never turns blue). */
  ink?: string;
  /** Start hidden (call `appear` to swirl it in). */
  hidden?: boolean;
}

const reduced = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function mountOrb(
  canvas: HTMLCanvasElement,
  o: OrbOptions = {},
): OrbHandle {
  const D = o.display ?? 28;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(D * dpr);
  canvas.height = Math.round(D * dpr);
  canvas.style.width = `${D}px`;
  canvas.style.height = `${D}px`;
  const ctx = canvas.getContext("2d");
  const inkHex = (o.ink ?? "#0f0f10").toLowerCase();
  const ink = hex(inkHex);
  const noBlue = inkHex === "#ffffff";
  const small = D < 44;
  // The 3×3×3 cube's eight corners (the dots that show corner-on).
  let pos: Vec[] = [];
  for (const x of [-1, 1])
    for (const y of [-1, 1]) for (const z of [-1, 1]) pos.push([x, y, z]);
  let tgt = POSES[o.state ?? "breathing"];
  const cur: Pose = { ...tgt };
  let appearT = o.hidden ? -1e9 : 9;
  let vanishT = o.hidden ? 1 : -1;
  let thinking = 0;
  let busy = 0;
  let thinkT = 0;
  let move: {
    a: number;
    l: number;
    dir: number;
    t: number;
    dur: number;
  } | null = null;
  let lastMove: { a: number; l: number } | null = null;
  let wait = 0.6;
  let glyphName: string | null = null;
  let gk = 0;
  let gmap: [number, number][] | null = null;
  let proj: Pt[] = [];
  let pulseT = -1;
  let t = 0;
  let last = performance.now();
  let spinA = 0;
  let alive = true;
  let raf = 0;
  let running = false;

  const col = (a: number) => `rgba(${ink.join(",")},${a})`;
  const newMove = () => {
    let a = 0;
    let l = 0;
    let tries = 0;
    do {
      a = Math.floor(Math.random() * 3);
      l = Math.floor(Math.random() * 3) - 1;
      tries++;
    } while (lastMove && lastMove.a === a && lastMove.l === l && tries < 10);
    move = {
      a,
      l,
      dir: Math.random() < 0.5 ? 1 : -1,
      t: 0,
      dur: thinking ? 0.34 : 0.7,
    };
    lastMove = move;
  };
  const rot = (p: Vec, a: number, ang: number): Vec => {
    const [b, c] = OTH[a];
    const q = p.slice() as Vec;
    const cs = Math.cos(ang);
    const sn = Math.sin(ang);
    q[b] = p[b] * cs - p[c] * sn;
    q[c] = p[b] * sn + p[c] * cs;
    return q;
  };
  const assignGlyph = (name: string) => {
    let g = GLYPHS[name];
    if (!g) return (gmap = null);
    if (g.length > pos.length)
      g = pos.map((_, q) => g[Math.floor((q * g.length) / pos.length)]);
    const S = D * dpr;
    const c = S / 2;
    const u = S * 0.13;
    const gp = g.map(
      (q) => [c + (q[0] - 2) * u, c + (q[1] - 2) * u] as [number, number],
    );
    const used = new Set<number>();
    const map: ([number, number] | undefined)[] = new Array(pos.length);
    gp.forEach((q) => {
      let best = -1;
      let bd = 1e9;
      for (let i = 0; i < pos.length; i++) {
        if (used.has(i) || !proj[i]) continue;
        const d = Math.hypot(proj[i][0] - q[0], proj[i][1] - q[1]);
        if (d < bd) {
          bd = d;
          best = i;
        }
      }
      if (best > -1) {
        used.add(best);
        map[best] = q;
      }
    });
    for (let i = 0; i < pos.length; i++) {
      if (map[i]) continue;
      let bd = 1e9;
      let bq = gp[0];
      gp.forEach((q) => {
        const d = proj[i]
          ? Math.hypot(proj[i][0] - q[0], proj[i][1] - q[1])
          : 0;
        if (d < bd) {
          bd = d;
          bq = q;
        }
      });
      map[i] = bq;
    }
    gmap = map as [number, number][];
  };
  /** Nothing left to animate: draw this frame and let the loop sleep. */
  // Idle (PR review): a hidden orb draws nothing until it appears, and with reduced motion a thinking orb holds still, so neither needs a frame.
  const settled = () =>
    appearT < -1e8 ||
    ((!(thinking || busy) || reduced()) &&
      !move &&
      thinkT < 0.002 &&
      appearT > 3 &&
      (vanishT < 0 || vanishT > 0.4) &&
      pulseT < 0 &&
      Math.abs(gk - (glyphName ? 1 : 0)) < 0.002 &&
      Math.abs(spinA - Math.round(spinA / (Math.PI / 2)) * (Math.PI / 2)) <
        0.001);

  function frame(now: number) {
    if (!alive || !ctx) return;
    if (!canvas.isConnected) {
      running = false;
      return;
    }
    const rm = reduced();
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    t += dt;
    appearT += rm ? 9 : dt;
    if (vanishT >= 0) vanishT += rm ? 9 : dt;
    const kk = 1 - Math.pow(0.03, dt);
    (Object.keys(cur) as (keyof Pose)[]).forEach((q) => {
      cur[q] = lerp(
        cur[q],
        q === "sphere" && tgt[q] < 0 ? (Math.sin(t * 1.3) + 1) / 2 : tgt[q],
        kk,
      );
    });
    const want = rm ? 0 : thinking || busy;
    thinkT = lerp(thinkT, want, 1 - Math.pow(0.01, dt));
    const live = Math.max(thinkT, 0);
    spinA += (cur.spin * live + thinkT * 0.9) * dt * 1.3; // his orb.js: the whole cube turns while it works (see the header)
    if (live < 0.05)
      spinA = lerp(
        spinA,
        Math.round(spinA / (Math.PI / 2)) * (Math.PI / 2),
        1 - Math.pow(0.02, dt),
      );
    if (move) {
      const m = move;
      m.t += dt / m.dur;
      if (m.t >= 1) {
        pos = pos.map((p) =>
          p[m.a] === m.l
            ? (rot(p, m.a, (m.dir * Math.PI) / 2).map(Math.round) as Vec)
            : p,
        );
        move = null;
        wait =
          (thinking ? 0.08 : 1 / Math.max(0.1, cur.rate)) *
          (0.6 + Math.random() * 0.8);
      }
    } else if (gk < 0.3 && want) {
      wait -= dt;
      if (wait <= 0) newMove();
    }
    const mv = move as { a: number; l: number; dir: number; t: number } | null;
    const mang = mv ? ((mv.dir * Math.PI) / 2) * ease(Math.min(1, mv.t)) : 0;
    gk = lerp(gk, glyphName ? 1 : 0, rm ? 1 : 1 - Math.pow(0.004, dt));
    const rx = lerp(ISO_X, cur.rx, live);
    const ry = lerp(ISO_Y, cur.ry, live) + spinA;
    const cx = Math.cos(rx);
    const sx = Math.sin(rx);
    const cy = Math.cos(ry);
    const sy = Math.sin(ry);
    const S = D * dpr;
    const c = S / 2;
    let pul = 1;
    if (pulseT >= 0) {
      pulseT += dt;
      pul *= 1 + 0.12 * Math.sin(Math.min(1, pulseT / 0.35) * Math.PI);
      if (pulseT > 0.35) pulseT = -1;
    }
    const sc = ((S * 0.36) / 1.63) * pul;
    const sph = Math.max(0, Math.min(1, cur.sphere)) * live;
    const rotV = (v: Vec): Vec => {
      const x1 = v[0] * cy + v[2] * sy;
      const z1 = -v[0] * sy + v[2] * cy;
      return [x1, v[1] * cx - z1 * sx, v[1] * sx + z1 * cx];
    };
    const nz = (
      [
        [1, 0, 0],
        [-1, 0, 0],
        [0, 1, 0],
        [0, -1, 0],
        [0, 0, 1],
        [0, 0, -1],
      ] as Vec[]
    ).map((n) => {
      const v = (rotV(n)[2] + 0.02) / 0.2;
      return v < 0 ? 0 : v > 1 ? 1 : v * v * (3 - 2 * v);
    });
    let pts: Pt[] = pos.map((p) => {
      const moving = !!mv && p[mv.a] === mv.l;
      let v: Vec = moving ? rot(p, mv!.a, mang) : (p.slice() as Vec);
      let vis = 0;
      for (let a = 0; a < 3; a++) {
        if (v[a] > 0.6) vis = Math.max(vis, nz[a * 2]);
        if (v[a] < -0.6) vis = Math.max(vis, nz[a * 2 + 1]);
      }
      if (sph > 0) {
        const L = Math.hypot(v[0], v[1], v[2]);
        const R = 1.45;
        v = [
          lerp(v[0], (v[0] / L) * R, sph),
          lerp(v[1], (v[1] / L) * R, sph),
          lerp(v[2], (v[2] / L) * R, sph),
        ];
      }
      const r = rotV(v);
      if (sph > 0) {
        let d = (r[2] + 0.35) / 0.6;
        d = d < 0 ? 0 : d > 1 ? 1 : d;
        vis = lerp(vis, d, sph);
      }
      // At rest only the corner-on lattice shows (his band): a dot caught between rings fades as it winds down.
      const rr = Math.hypot(r[0], r[1]) / 1.633;
      if (rr > 0.28 && rr < 0.72) vis *= 1 - (1 - live) * (1 - gk);
      return [
        c + r[0] * sc,
        c - r[1] * sc,
        r[2],
        vis,
        moving ? Math.sin(Math.min(1, mv!.t) * Math.PI) : 0,
      ];
    });
    proj = pts;
    if (glyphName && !gmap) assignGlyph(glyphName);
    const e5 = ease(Math.min(1, gk));
    if (gmap && gk > 0.001)
      pts = pts.map((p, i) => [
        lerp(p[0], gmap![i][0], e5),
        lerp(p[1], gmap![i][1], e5),
        p[2],
        lerp(p[3], 1, e5),
        0,
      ]);
    if (!glyphName && gk < 0.002) gmap = null;
    if (appearT < 3 || vanishT >= 0) {
      pts = pts.map((p, i) => {
        const k =
          vanishT >= 0
            ? 1 - Math.min(1, vanishT / 0.22)
            : Math.max(0, Math.min(1, (appearT - i * 0.075) / 0.5));
        const e = ease(k);
        const ang = (1 - e) * 2.4;
        const dx = p[0] - c;
        const dy = p[1] - c;
        return [
          c + (dx * Math.cos(ang) - dy * Math.sin(ang)) * e,
          c + (dx * Math.sin(ang) + dy * Math.cos(ang)) * e,
          p[2],
          p[3] * Math.min(1, k * 1.6),
          p[4],
          e,
        ];
      });
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, S, S);
    const r0 = S * (small ? 0.085 : D > 200 ? 0.042 : 0.058) * (1 - e5 * 0.42);
    const order = pts.map((_, i) => i).sort((a, b) => pts[a][2] - pts[b][2]);
    for (const i of order) {
      const p = pts[i];
      if (p[3] < 0.02) continue;
      // The moving slice is sky blue outright (Nov 24, the review: blending ink into sky went a muddy navy mid-turn).
      ctx.fillStyle =
        p[4] > 0.02 && !noBlue ? `rgba(${SKY.join(",")},${p[3]})` : col(p[3]);
      ctx.beginPath();
      ctx.arc(p[0], p[1], r0 * (p[5] == null ? 1 : 0.35 + 0.65 * p[5]), 0, 7);
      ctx.fill();
    }
    if (settled()) {
      running = false;
      return;
    }
    raf = requestAnimationFrame(frame);
  }
  const wake = () => {
    if (!alive || running) return;
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };
  wake();
  // Reduced motion switched off while a thinking orb sat still (PR review): wake it so it turns again.
  const motionQuery =
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;
  const onMotion = () => wake();
  motionQuery?.addEventListener("change", onMotion);
  return {
    canvas,
    set(s) {
      tgt = POSES[s] ?? POSES.breathing;
      wake();
    },
    appear(now = false) {
      appearT = now ? 9 : 0;
      vanishT = -1;
      spinA = 0;
      wake();
    },
    vanish() {
      vanishT = 0;
      wake();
    },
    think(on) {
      const v = on ? 1 : 0;
      if (v === thinking) return;
      thinking = v;
      if (on && !move && !glyphName) wait = 0;
      wake();
    },
    busy(on) {
      const v = on ? 1 : 0;
      if (v === busy) return;
      busy = v;
      if (on && !move) wait = 0;
      wake();
    },
    glyph(name) {
      glyphName = name ?? null;
      gmap = null;
      wake();
    },
    pulse() {
      if (!reduced()) {
        pulseT = 0;
        wake();
      }
    },
    destroy() {
      alive = false;
      cancelAnimationFrame(raf);
      motionQuery?.removeEventListener("change", onMotion);
    },
  };
}
