"use client";
import ScrollSequence from "./ScrollSequence";
import styles from "./sequence.module.css";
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
  return (
    <ScrollSequence heading="specialties-heading" labels={specialties.map(([title]) => title)}>
      {(active, navigation) => (
        <>
          <div>
            <span className={ui.label}>Specialized solutions</span>
            <h2 id="specialties-heading">When the work crosses teams.</h2>
            <div className={styles.picture}>
              <Image
                key={active}
                src={`/home/studio/${["p5", "d1", "d2", "p6", "d3", "p4"][active]}.webp`}
                fill
                sizes="(min-width:900px) 510px,90vw"
                className={css.swap}
                alt=""
              />
            </div>
            <div className={styles.caption} aria-live="polite">
              {specialties.map(([name, text], i) => (
                <p key={name} aria-hidden={i !== active}>
                  <span className="sr-only">{name}. </span>
                  {text}
                </p>
              ))}
            </div>
          </div>
          {navigation}
        </>
      )}
    </ScrollSequence>
  );
}
