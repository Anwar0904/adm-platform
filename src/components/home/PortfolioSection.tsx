"use client";

import { useState } from "react";
import ui from "./editorial.module.css";
import css from "./studio.module.css";

const directions = [
  { name: "Sunrise", line: "Beat the sun to the summit.", action: "Find a sunrise hike", color: "#ff9965" },
  { name: "Alpine", line: "A little further from the road.", action: "Explore the trails", color: "#66d9bb" },
  { name: "Twilight", line: "Stay for the stars.", action: "Plan a night walk", color: "#aca4ff" },
];

// Three art directions share one landscape. Change its light and depth in place.
function Landscape() {
  return (
    <svg viewBox="0 0 640 440" preserveAspectRatio="xMidYMid slice" className={css.landscape} aria-hidden="true">
      <defs>
        <linearGradient id="adm-sky" x2="0" y2="1">
          <stop stopColor="var(--sky)" />
          <stop offset=".65" stopColor="var(--light)" />
        </linearGradient>
        <linearGradient id="adm-haze" x2="0" y2="1">
          <stop stopColor="var(--ridge)" />
          <stop offset="1" stopColor="var(--light)" />
        </linearGradient>
      </defs>
      <rect width="640" height="440" fill="url(#adm-sky)" />
      <g className={css.sun} fill="#fff4cd">
        <circle cx="452" cy="138" r="92" opacity=".09" />
        <circle cx="452" cy="138" r="72" opacity=".17" />
        <circle cx="452" cy="138" r="54" />
      </g>
      <path fill="url(#adm-haze)" d="M0 154L83 111 188 178 236 146 255 155 321 93 367 144 390 140 439 175 534 106 555 130 571 124 640 176V440H0Z"/>
      <path fill="#fff5da" opacity=".64" d="M270 141l51-48 46 51-32-21 5 17-20-25-13 24 2-14zM492 137l42-31 21 24-20-12-9 16 2-14z"/>
      <path fill="var(--middle)" d="M0 119L94 161 147 174 229 210 299 212 381 244 450 227 508 190 590 174 640 146V440H0Z"/>
      <path fill="var(--near)" d="M0 192Q75 189 132 230T305 274L369 304 450 277Q533 214 640 212V440H0Z"/>
      <path fill="#061d2b" d="M0 232Q118 228 222 293T397 331Q518 288 640 237V440H0Z"/>
      <path d="M640 323Q477 327 454 347T514 379Q576 404 405 450H315Q530 399 478 383T440 346Q465 325 640 323" fill="var(--light)" opacity=".8" />
      <g stroke="#132938" strokeWidth="2" fill="none" strokeLinecap="round">
        <path d="M194 104q8-2 13 5 6-8 14-7m11-18q6-1 9 4 4-6 11-5m-70 3q5 0 8 4 4-6 9-5"/>
      </g>
    </svg>
  );
}

export default function PortfolioSection() {
  const [choice, choose] = useState(0);
  const [story, setStory] = useState(false);
  const direction = directions[choice];
  return (
    <section className={`${ui.band} ${css.studio}`} aria-labelledby="example-heading">
      <div className={`${ui.wrap} ${ui.split} items-center`}>
        <div>
          <span className={ui.label}>Interactive concept · Outdoor travel</span>
          <h2 id="example-heading">One campaign.<br />Three ways to tell it.</h2>
          <p>Imagine a local guide launching a new walking tour. Pick a mood, then see how the same campaign fits a website and a social story.</p>
          <div className={css.controls} role="group" aria-label="Art direction">
            {directions.map(({ name, color }, i) => (
              <button type="button" key={name} aria-pressed={choice === i} onClick={() => choose(i)}>
                <i aria-hidden="true" style={{ background: color }} />{name}
              </button>
            ))}
          </div>
          <div className={css.formats} role="group" aria-label="Campaign format">
            <button type="button" aria-pressed={!story} onClick={() => setStory(false)}>Website</button>
            <button type="button" aria-pressed={story} onClick={() => setStory(true)}>Social story</button>
          </div>
        </div>
        <div className={css.stage} data-reveal>
          <div className={css.art} data-story={story} data-light={choice}>
            <Landscape />
            <div className={css.mast}><b>RIDGELINE</b><span>{story ? "01 / 03" : "FIELD NOTES　↗"}</span></div>
            <div className={css.poster} aria-live="polite" aria-atomic="true">
              <span className="sr-only">{direction.name} {story ? "social story" : "website"} concept</span>
              <div key={direction.name + story}>
                <strong>{direction.line}</strong>
                <span>{direction.action}　↗</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
