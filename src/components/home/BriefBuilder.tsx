"use client";

import { useState } from "react";
import Link from "@/components/layout/PublicRouteLink";
import ui from "./editorial.module.css";
import css from "./studio.module.css";

const goals = [
  ["Launch a product", "prototype the first task a customer needs to complete", "technology"],
  ["Reach the right customers", "connect a search campaign to a focused landing page", "marketing"],
  ["Automate routine work", "test an assistant that drafts replies for my team to review", "ai"],
  ["Find out what drives sales", "trace qualified enquiries back to the campaigns that generated them", "data"],
  ["Update a system", "replace one workflow while keeping the current system running", "technology"],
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
    <section id="project-brief" className={`${ui.band} ${ui.spotlight} scroll-mt-24`} aria-labelledby="brief-title">
      <div className={`${ui.wrap} ${ui.split} items-center`}>
        <div>
          <span className={ui.label}>Project planner</span>
          <h2 id="brief-title">Start with two choices.</h2>
          <p>Get a draft you can copy and edit. Nothing is sent.</p>
          <label className={css.field}>What would you like to do?
            <select value={goal} onChange={e => { setGoal(Number(e.target.value)); setStatus(""); }}>
              {goals.map(([name], i) => <option key={name} value={i}>{name}</option>)}
            </select>
          </label>
          <label className={css.field}>What do you have today?
            <select value={start} onChange={e => { setStart(Number(e.target.value)); setStatus(""); }}>
              {starts.map(([name], i) => <option key={name} value={i}>{name}</option>)}
            </select>
          </label>
        </div>
        <div className={ui.sheet} data-reveal>
          <span className="text-[13px] font-semibold text-blue-800">Your brief · {label}</span>
          <div aria-live="polite"><blockquote key={brief} className={css.draft}>{brief}</blockquote></div>
          <div className={`${css.actions} flex flex-wrap items-center gap-5`}>
            <button className={css.copy} type="button" onClick={copy}>Copy brief</button>
            <Link className="font-semibold text-blue-800 underline underline-offset-4" href={`/services/${slug}`}>Explore {slug === "ai" ? "AI" : slug}</Link>
            <Link className="font-semibold text-blue-800 underline underline-offset-4" href="/contact">Contact ADM →</Link>
          </div>
          <div role="status" className="mt-3 text-sm">{status}</div>
        </div>
      </div>
    </section>
  );
}
