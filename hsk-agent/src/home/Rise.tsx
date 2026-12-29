// A section's heading, whose words come up one after another when it is first seen. They are there all along (only
// moved, never hidden), so a page saved or printed without scrolling shows every heading.
import { useSeen } from './live.ts';

export function Rise({ children }: { children: string }) {
  const [ref, seen] = useSeen<HTMLHeadingElement>(0.2);
  return <h2 ref={ref} className={`h-rise${seen ? ' go' : ''}`}>{children.split(' ').map((w, i) => <span key={i}><span style={{ ['--i' as string]: i }}>{w}</span> </span>)}</h2>;
}
