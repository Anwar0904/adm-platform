"use client";
import motion from "./interactive.module.css";

import { useState } from "react";
import Link from "@/components/layout/PublicRouteLink";
import ui from "./editorial.module.css";
import css from "./studio.module.css";

const goals = [
  ["Launch a product", "prototype the first task a customer needs to complete", "technology"],
  ["Reach the right customers", "connect a search campaign to a focused landing page", "marketing"],
  ["Automate routine work", "test an assistant that drafts replies for my team to review", "ai"],
  [
    "Find out what drives sales",
    "trace qualified enquiries back to the campaigns that generated them",
    "data",
  ],
  ["Open an online store", "connect the catalogue, checkout and delivery options for my store", "technology"],
  ["Introduce AI to my team", "pilot an AI assistant with clear data access and human review", "ai"],
];
const starts = [
  ["An idea", "I have a concept and need help defining the first release."],
  ["A working product", "I have a working product and want to improve it."],
  ["An existing team", "My team needs help with part of a larger project."],
];

export default function BriefBuilder() {
  const [goal, setGoal] = useState(0);
  const [start, setStart] = useState(0);
  const [status, setStatus] = useState("");
  const [label, task, slug] = goals[goal];
  const brief = starts[start][1] + " I’d like to " + task + ". What would the first step involve?";

  async function copy() {
    try {
      await navigator.clipboard.writeText(brief);
      setStatus("Brief copied. Paste it into your enquiry when you’re ready.");
    } catch {
      setStatus("Select the text above to copy it manually.");
    }
  }

  return (
    <section
      id="project-brief"
      className={`${ui.band} ${ui.spotlight} scroll-mt-24`}
      aria-labelledby="brief-title"
    >
      <div className={`${ui.wrap} ${ui.split} items-center`}>
        <div>
          <span className={ui.label}>Project planner</span>
          <h2 id="brief-title">What would you like to achieve?</h2>
          <div className="mt-6">
            {goals.map(([name], i) => (
              <button
                key={name}
                type="button"
                className={motion.row}
                onClick={() => {
                  setGoal(i);
                  setStatus("");
                }}
                aria-pressed={goal === i}
              >
                {name}
              </button>
            ))}
          </div>
          <label className={css.field}>
            What do you have today?
            <select
              value={start}
              onChange={(e) => {
                setStart(Number(e.target.value));
                setStatus("");
              }}
            >
              {starts.map(([name], i) => (
                <option key={name} value={i}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className={ui.sheet} data-reveal>
          <span className="text-[13px] font-semibold text-blue-800">Your project brief · {label}</span>
          <div aria-live="polite">
            <blockquote key={brief} className={css.draft}>
              {brief}
            </blockquote>
            <strong>First step</strong>
            <p className="mb-6">
              {
                [
                  "Sketch the task a customer needs to finish.",
                  "Choose one audience and one measurable action.",
                  "List the handoffs in the manual workflow.",
                  "Pick a decision and the data needed to make it.",
                  "List your products and delivery regions.",
                  "Pick a low-risk task and a reviewer.",
                ][goal]
              }
            </p>
          </div>
          <div className={`${css.actions} flex flex-wrap items-center gap-5`}>
            <button className={css.copy} type="button" onClick={copy}>
              Copy brief
            </button>
            <Link
              className="font-semibold text-blue-800 underline underline-offset-4"
              href={`/services/${slug}`}
            >
              Explore {slug === "ai" ? "AI" : slug}
            </Link>
            <Link className="font-semibold text-blue-800 underline underline-offset-4" href="/consultation">
              Book a consultation
            </Link>
          </div>
          <p>Copy your brief to take it with you. Nothing is sent automatically.</p>
          <div role="status" className="mt-3 text-sm">
            {status}
          </div>
        </div>
      </div>
    </section>
  );
}
