// Types for orb.js, the Leland thinking orb (a designer's canvas script,
// copied in unchanged apart from its export).
export type Orb = {
  set(state: string): void;
  appear(): void;
  vanish(): void;
  busy(on: boolean): void;
  think(on: boolean): void;
  glyph(name: string | null): void;
  pulse(): void;
  speed(v: number): void;
  ink(hex: string): void;
  destroy(): void;
};
declare const Orbs: {
  mount(
    canvas: HTMLCanvasElement,
    options?: {
      state?: string;
      display?: number;
      ink?: string;
      paper?: string;
      speed?: number;
      noBlue?: boolean;
    },
  ): Orb;
  states: string[];
  glyphs: string[];
};
export default Orbs;
