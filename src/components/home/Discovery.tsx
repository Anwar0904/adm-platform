"use client";
import { useRef, useState, useEffect, Children, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import css from "./interactive.module.css";
import studio from "./studio.module.css";

export function Gallery({ children, label }: { children: ReactNode; label: string }) {
  const track = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; offset: number; active: boolean } | null>(null);
  const [bounds, setBounds] = useState({ start: true, end: false });
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const update = () => {
      const start = el.scrollLeft < 2,
        end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 2;
      setBounds((old) => (old.start === start && old.end === end ? old : { start, end }));
    };
    const size = new ResizeObserver(update);
    size.observe(el);
    el.addEventListener("scroll", update);
    return () => {
      size.disconnect();
      el.removeEventListener("scroll", update);
    };
  }, []);
  function shift(dir: number) {
    const el = track.current;
    if (!el) return;
    const width = el.firstElementChild?.getBoundingClientRect().width ?? el.clientWidth;
    el.scrollBy({
      left: dir * (width + 20),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }
  return (
    <div role="group" aria-label={label}>
      <div className={css.arrows} style={{ visibility: bounds.start && bounds.end ? "hidden" : "visible" }}>
        <button
          type="button"
          disabled={bounds.start}
          onClick={() => shift(-1)}
          aria-label={"Previous " + label}
        >
          <ChevronLeft />
        </button>
        <button type="button" disabled={bounds.end} onClick={() => shift(1)} aria-label={"Next " + label}>
          <ChevronRight />
        </button>
      </div>
      <div
        ref={track}
        className={css.track}
        onDragStart={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          drag.current =
            e.pointerType === "mouse" && e.button === 0
              ? { x: e.clientX, offset: e.currentTarget.scrollLeft, active: false }
              : null;
        }}
        onPointerMove={(e) => {
          const start = drag.current;
          if (!e.buttons || !start) return;
          const dx = start.x - e.clientX;
          if (!start.active && Math.abs(dx) < 6) return;
          if (!start.active) {
            start.active = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            e.currentTarget.style.scrollSnapType = "none";
          }
          e.currentTarget.scrollLeft = start.offset + dx;
        }}
        onLostPointerCapture={(e) => {
          e.currentTarget.style.scrollSnapType = "";
        }}
        onClickCapture={(e) => {
          if (e.detail && drag.current?.active) e.preventDefault();
          drag.current = null;
        }}
      >
        {children}
      </div>
    </div>
  );
}

export function Topics({ categories, children }: { categories: string[]; children: ReactNode }) {
  const [active, choose] = useState<string | null>(null);
  const labels = Array.from(new Set(categories));
  const visible = Children.toArray(children).filter((_, i) => active === null || categories[i] === active);
  return (
    <>
      {labels.length > 1 && (
        <div className={studio.controls} role="group" aria-label="Filter articles">
          {[null, ...labels].map((label) => (
            <button
              type="button"
              key={label ?? "__all"}
              aria-pressed={active === label}
              onClick={() => choose(label)}
            >
              {label ?? "All"}
            </button>
          ))}
        </div>
      )}
      <div key={active} className={css.stories}>
        {visible}
      </div>
    </>
  );
}
