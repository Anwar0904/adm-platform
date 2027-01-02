"use client";
import { useEffect, useRef, useState } from "react";
import css from "./interactive.module.css";
import ui from "./editorial.module.css";

const steps = [
  [
    "Discover",
    "We agree on the problem, who it affects and how we’ll know we’ve solved it. You get a brief everyone can refer to.",
  ],
  ["Define", "Agree on the first release, the decisions it depends on and how to measure success."],
  [
    "Design",
    "Try the key screens in a prototype and tell us what feels awkward while changes are still inexpensive.",
  ],
  [
    "Develop",
    "Review working features as they take shape, including the handoffs between your site and existing tools.",
  ],
  [
    "Launch",
    "Check the journeys customers depend on, agree on a release plan and walk through the controls your team will use.",
  ],
  [
    "Improve",
    "Compare real usage with the original brief. Choose the next change based on where people still need help.",
  ],
];

const sketches = [
  <g key="0">
    <path d="M60 58h210M60 82h150M60 106h190M60 130h86" />
  </g>,
  <g key="1">
    <path d="M140 45h60v30h-60zM170 75v20M70 115V95h200v20M170 95v20M40 115h60v30H40zM140 115h60v30h-60zM240 115h60v30h-60z" />
  </g>,
  <g key="2">
    <path d="M24 48h125v100H24zM24 48l125 100M24 148 149 48M175 65h130M175 85h100M175 120h70v18h-70z" />
  </g>,
  <g key="3">
    <path d="M121 64 81 100l40 35M220 64l40 36-40 35M184 53l-28 92" />
  </g>,
  <g key="4">
    <circle cx="170" cy="99" r="53" />
    <path d="M140 96l22 22 40-43" />
  </g>,
  <g key="5">
    <path d="M35 55v88h270M45 129l54-43 66 20 62-52 42 16 35-24" />
  </g>,
];
export default function ProcessSection() {
  const [step, select] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!list.current || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          if (e.isIntersecting && window.matchMedia("(min-width:900px)").matches)
            select(Number(e.target.getAttribute("data-step")));
      },
      { rootMargin: "-38% 0px -40% 0px" },
    );
    list.current.querySelectorAll("button").forEach((b) => observer.observe(b));
    return () => observer.disconnect();
  }, []);
  return (
    <section className={ui.band} aria-labelledby="process-heading">
      <div className={`${ui.wrap} ${ui.split}`}>
        <div className={css.sticky}>
          <span className={ui.label}>How we work</span>
          <h2 id="process-heading">From first sketch to launch.</h2>
          <div className={css.drawing}>
            <svg viewBox="0 0 340 175" fill="none" stroke="#7adfff" strokeWidth="2" aria-hidden="true">
              <rect x="3" y="3" width="334" height="169" rx="9" />
              <path d="M4 26h332M14 15h4m5 0h4m5 0h4" />
              <g key={step}>{sketches[step]}</g>
            </svg>
          </div>
        </div>
        <div ref={list}>
          {steps.map(([name, description], i) => (
            <button
              key={name}
              type="button"
              aria-pressed={i === step}
              className={css.step}
              data-step={i}
              onClick={() => select(i)}
            >
              <strong>{name}</strong>
              <span>{description}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
