/* The brush kit: small wobbly shapes that every doodle is painted from.
   Everything is deterministic and rounded, so server and browser draw the same path. */

const r1 = (n: number) => Math.round(n * 10) / 10;

function noise(seed: number) {
  let s = (seed * 7919 + 17) | 0;
  return () => {
    s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
}

/** Closed, slightly uneven ellipse. */
function blobPath(rx: number, ry: number, seed: number, jitter: number) {
  const next = noise(seed);
  const n = 8;
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const k = 1 - jitter + next() * jitter * 2;
    return [Math.cos(a) * rx * k, Math.sin(a) * ry * k];
  });
  let d = `M${r1(pts[0][0])} ${r1(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [-1, 0, 1, 2].map((o) => pts[(i + o + n) % n]);
    d += `C${r1(p1[0] + (p2[0] - p0[0]) / 6)} ${r1(p1[1] + (p2[1] - p0[1]) / 6)} ${r1(p2[0] - (p3[0] - p1[0]) / 6)} ${r1(p2[1] - (p3[1] - p1[1]) / 6)} ${r1(p2[0])} ${r1(p2[1])}`;
  }
  return d + "Z";
}

/** Filled path. */
export const F = ({ d, c }: { d: string; c: string }) => <path d={d} fill={c} />;

/** Brush stroke. */
export const S = ({ d, c, w = 4 }: { d: string; c: string; w?: number }) => (
  <path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
);

/** Blob. */
export const B = ({ x, y, r, ry = r, c, rot = 0, j = 0.06 }: { x: number; y: number; r: number; ry?: number; c: string; rot?: number; j?: number }) => (
  <path d={blobPath(r, ry, Math.round(x * 3 + y * 5 + r), j)} transform={`translate(${x} ${y}) rotate(${rot})`} fill={c} />
);

/** Same dot in many places. */
export const Dots = ({ at, r, c }: { at: number[][]; r: number; c: string }) => (
  <>{at.map(([x, y]) => <B key={`${x}-${y}`} x={x} y={y} r={r} c={c} />)}</>
);

/** Pointed leaf growing from x,y. */
export const Leaf = ({ x, y, len, w, rot = 0, c, vein }: { x: number; y: number; len: number; w: number; rot?: number; c: string; vein?: string }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    <path d={`M0 0C${r1(w)} ${r1(-len * 0.28)} ${r1(w * 0.85)} ${r1(-len * 0.74)} 0 ${-len}C${r1(-w * 0.95)} ${r1(-len * 0.7)} ${r1(-w)} ${r1(-len * 0.24)} 0 0Z`} fill={c} />
    {vein && <S d={`M0 ${r1(-len * 0.1)}Q${r1(w * 0.15)} ${r1(-len * 0.5)} 0 ${r1(-len * 0.8)}`} c={vein} w={1.8} />}
  </g>
);

/** Ring of round petals. */
export const Petals = ({ x, y, n, dist, r, ry, c, turn = 0 }: { x: number; y: number; n: number; dist: number; r: number; ry: number; c: string; turn?: number }) => (
  <g transform={`translate(${x} ${y})`}>
    {Array.from({ length: n }, (_, i) => (
      <path key={i} d={blobPath(r, ry, i + n, 0.07)} transform={`rotate(${r1((i * 360) / n + turn)}) translate(0 ${-dist})`} fill={c} />
    ))}
  </g>
);

/** Tuft of grass between two x positions. */
export const Grass = ({ from, to, y, h, c }: { from: number; to: number; y: number; h: number; c: string[] }) => {
  const next = noise(from + to);
  const n = Math.round((to - from) / 4.2);
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const x = from + ((to - from) * i) / (n - 1);
        const lean = (x - (from + to) / 2) * 0.22 + (next() - 0.5) * 7;
        const tall = h * (0.65 + next() * 0.5);
        return <F key={i} c={c[i % c.length]} d={`M${r1(x - 3)} ${y}Q${r1(x - 2)} ${r1(y - tall * 0.6)} ${r1(x + lean)} ${r1(y - tall)}Q${r1(x + 4)} ${r1(y - tall * 0.5)} ${r1(x + 3.4)} ${y}Z`} />;
      })}
    </>
  );
};

/** Points of a regular star or gear, as a path. */
export function starPath(x: number, y: number, n: number, outer: number, inner: number, turn = -90) {
  const pts = Array.from({ length: n * 2 }, (_, i) => {
    const a = ((turn + (i * 180) / n) * Math.PI) / 180;
    const r = i % 2 ? inner : outer;
    return `${r1(x + Math.cos(a) * r)} ${r1(y + Math.sin(a) * r)}`;
  });
  return `M${pts.join("L")}Z`;
}

/** Repeat something around a centre. */
export const Spin = ({ x, y, n, turn = 0, children }: { x: number; y: number; n: number; turn?: number; children: React.ReactNode }) => (
  <>
    {Array.from({ length: n }, (_, i) => (
      <g key={i} transform={`translate(${x} ${y}) rotate(${r1(turn + (i * 360) / n)})`}>{children}</g>
    ))}
  </>
);
