"use client";
import { useState } from "react";
import css from "./interactive.module.css";
import Image from "next/image";
export { default as Goals } from "./BriefBuilder";
import ui from "./editorial.module.css";

const specialties = [
  ["Enterprise Solutions", "Connect orders, customer records and internal approvals across departments."],
  ["Media & Creative", "Give a campaign a consistent look across landing pages, ads and social posts."],
  [
    "Cloud & Cybersecurity",
    "Plan hosting, access controls and recovery around the systems your team relies on.",
  ],
  ["Digital Commerce", "Make it easier to compare products, check out and follow an order."],
  [
    "Marketing Technology & Automation",
    "Connect campaign forms to the right customer record and follow-up sequence.",
  ],
  ["Research & Innovation", "Test a product idea with a small prototype before committing to a full build."],
];

export function Specialties() {
  const [active, setActive] = useState(0);
  return (
    <section className={ui.band} aria-labelledby="specialties-heading">
      <div className={`${ui.wrap} ${ui.split} items-center`}>
        <div>
          <span className={ui.label}>Specialized solutions</span>
          <h2 id="specialties-heading">When the work crosses teams.</h2>
          <div className="relative mt-8 h-56 overflow-hidden rounded-xl">
            <Image
              key={active}
              src={`/home/studio/${["p5", "d1", "d2", "p6", "d3", "p4"][active]}.webp`}
              fill
              sizes="(min-width:900px) 510px,90vw"
              className={css.swap}
              alt=""
            />
          </div>
        </div>
        <div className={ui.rows}>
          {specialties.map(([title, description], i) => (
            <details
              key={title}
              name="specialties"
              open={i === active}
              onToggle={(e) => {
                if (e.currentTarget.open) setActive(i);
              }}
            >
              <summary>{title}</summary>
              <p>{description}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
