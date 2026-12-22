/** The mark in white, sized by height. Links that hold it carry the accessible name. */
export default function Logo({ size = 28 }: { size?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/Backdrops-White.svg" alt="" width={Math.round((size * 510) / 606)} height={size} />;
}
