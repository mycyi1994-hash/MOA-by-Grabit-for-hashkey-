/** A coin as the glass vault draws it (home.css .jc), at a size. The coin's name is always written beside it. */
export function CoinDot({ base, size = 28 }: { base: string; size?: number }) {
  return <span className={`jc jc-${base.toLowerCase()} still`} style={{ width: `${size / 14}rem`, height: `${size / 14}rem` }} aria-hidden />;
}
