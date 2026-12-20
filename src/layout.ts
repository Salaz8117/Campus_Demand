/** Responsive geometry in CSS px for the Heliotrope-inspired dithered sculpture hero. */
export type Layout = {
  vw: number;
  vh: number;
  dpr: number;
  compact: boolean;
  headPx: number;
  cx: number;
  eyeY: number;
  cellCss: number;
  hairHalf: number;
  nav: number;
  margin: number;
  words: {size: number; leftEdge: number; rightEdge: number; y: number};
};

const CROWN = 0.88;
const BOTTOM = -0.96;
const SPAN = CROWN - BOTTOM;

export function computeLayout(vw: number, vh: number, dprIn: number, cellCss = 1): Layout {
  const dpr = Math.min(2, Math.max(1, dprIn || 1));
  const compact = vw < 760 || vw / vh < 0.8;
  const margin = compact ? 20 : Math.round(Math.min(48, Math.max(24, vw * 0.032)));
  const nav = compact ? 62 : 76;

  if (compact) {
    const size = Math.round(Math.min(vw * 0.135, 62));
    const top = nav + 18 + size * 1.9 + 14;
    const room = Math.max(220, vh * 0.68 - top);
    const headPx = Math.max(165, Math.min(vw * 0.56, room / SPAN));
    const eyeY = top + CROWN * headPx * 0.88;
    return {
      vw,
      vh,
      dpr,
      compact,
      headPx,
      cx: vw / 2,
      eyeY,
      cellCss,
      hairHalf: headPx * 0.58,
      nav,
      margin,
      words: {size, leftEdge: vw / 2, rightEdge: vw / 2, y: nav + 18},
    };
  }

  // Desktop: dramatic full-height sculpture centered between flanking serif headline
  let headPx = (vh * 0.82 - nav) / SPAN;
  headPx = Math.max(220, Math.min(headPx, vw * 0.25, 420));
  const eyeY = vh * 0.515;
  const cx = vw * 0.5;
  const hairHalf = headPx * 0.62;
  const gap = Math.max(22, headPx * 0.08);
  const leftEdge = cx - hairHalf - gap;
  const rightEdge = cx + hairHalf + gap;
  const size = Math.round(Math.max(46, Math.min(vw * 0.082, (leftEdge - margin) / 2.65, vh * 0.165)));

  return {
    vw,
    vh,
    dpr,
    compact,
    headPx,
    cx,
    eyeY,
    cellCss,
    hairHalf,
    nav,
    margin,
    words: {size, leftEdge, rightEdge, y: eyeY - headPx * 0.02},
  };
}
