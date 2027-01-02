import { useEffect, useRef, useState, type ReactNode, type CSSProperties } from "react";
import ui from "./editorial.module.css";
import styles from "./sequence.module.css";

// Each item owns an equal interval of normal document scroll. The browser
// handles momentum, direction changes, anchor jumps and the sticky release.
export default function ScrollSequence({
  heading,
  labels,
  children,
}: {
  heading: string;
  labels: string[];
  children: (index: number, navigation: ReactNode) => ReactNode;
}) {
  const root = useRef<HTMLElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const count = labels.length;
  useEffect(() => {
    const track = root.current,
      sticky = panel.current;
    if (!track || !sticky) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0,
      travel = 0,
      top = 0,
      last = -1;
    const update = () => {
      frame = 0;
      if (!travel) return;
      const distance = top - track.getBoundingClientRect().top;
      const next = Math.max(0, Math.min(count - 1, Math.floor((count * distance) / travel)));
      if (next !== last) {
        last = next;
        setActive(next);
      }
    };
    const schedule = () => {
      if (!frame && travel) frame = requestAnimationFrame(update);
    };
    function measure() {
      if (!track || !sticky) return;
      top = parseFloat(getComputedStyle(track).getPropertyValue("--offset"));
      const enabled = !motion.matches && sticky.offsetHeight + top <= window.innerHeight + 1;
      track.dataset.pinned = String(enabled);
      travel = enabled ? track.offsetHeight - sticky.offsetHeight : 0;
      last = -1;
      schedule();
    }
    const observer = new ResizeObserver(measure);
    observer.observe(sticky);
    measure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", measure);
    motion.addEventListener("change", measure);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", measure);
      motion.removeEventListener("change", measure);
    };
  }, [count]);
  function jump(index: number) {
    const track = root.current,
      sticky = panel.current;
    if (track && sticky && track.dataset.pinned === "true") {
      const top = parseFloat(getComputedStyle(sticky).top);
      const travel = track.offsetHeight - sticky.offsetHeight;
      const distance = track.getBoundingClientRect().top - top + (travel * (index + 0.5)) / count;
      window.scrollBy({ top: distance, behavior: "instant" });
    }
    setActive(index);
  }
  const navigation = (
    <div className={styles.navigation}>
      <div className={styles.buttons}>
        {labels.map((label, index) => (
          <button key={label} type="button" aria-pressed={active === index} onClick={() => jump(index)}>
            {label}
          </button>
        ))}
      </div>
      <div className={styles.meter} aria-hidden="true">
        <span style={{ transform: "scaleX(" + (active + 1) / count + ")" }} />
      </div>
    </div>
  );
  return (
    <section
      ref={root}
      className={styles.track}
      aria-labelledby={heading}
      style={{ "--count": count } as CSSProperties}
    >
      <div ref={panel} className={`${ui.band} ${styles.panel}`}>
        <div className={`${ui.wrap} ${ui.split} ${styles.layout}`}>{children(active, navigation)}</div>
      </div>
    </section>
  );
}
