"use client";

import { useEffect, useRef, type ReactNode } from "react";

export default function HomeMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const container = root.current;
    if (!container || !window.IntersectionObserver || !Element.prototype.animate) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches) return;

    // Leave content visible by default, including on slow connections and anchor navigation.
    const active = new Set<Animation>();
    const observer = new IntersectionObserver(entries => {
      let order = 0;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const node = entry.target;
        observer.unobserve(node);
        if (node.matches(":focus-within") || entry.boundingClientRect.top < 0) continue;
        const animation = node.animate(
          [{ opacity: 0.25, translate: "0 26px" }, { opacity: 1, translate: "0 0" }],
          { duration: 620, delay: Math.min(order++, 2) * 85, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" }
        );
        active.add(animation);
        animation.onfinish = () => active.delete(animation);
      }
    }, { rootMargin: "0px 0px -24px 0px" });

    container.querySelectorAll("[data-reveal], section h2, section ol > li").forEach(node => observer.observe(node));
    const stop = () => {
      observer.disconnect();
      active.forEach(animation => animation.cancel());
      active.clear();
    };
    motion.addEventListener("change", stop);
    return () => {
      motion.removeEventListener("change", stop);
      stop();
    };
  }, []);

  return <div ref={root}>{children}</div>;
}
