"use client";
import Image from "next/image";
import motion from "./interactive.module.css";
import { useState } from "react";
import ui from "./editorial.module.css";
import css from "./studio.module.css";

const directions = [
  { name: "Sunrise", line: "Beat the sun to the summit.", color: "#ff9965" },
  { name: "Alpine", line: "A little further from the road.", color: "#66d9bb" },
  { name: "Twilight", line: "Stay for the stars.", color: "#aca4ff" },
];

export default function PortfolioSection() {
  const [choice, choose] = useState(0);
  const [story, setStory] = useState(false);
  const [position, setPosition] = useState(24);
  const direction = directions[choice];
  return (
    <section className={`${ui.band} ${css.studio}`} aria-labelledby="example-heading">
      <div className={`${ui.wrap} ${ui.split} items-center`}>
        <div>
          <span className={ui.label}>Interactive concept · Outdoor travel</span>
          <h2 id="example-heading">
            One trail.
            <br />
            Three stories.
          </h2>
          <p>
            Imagine a local guide launching a new walking tour. Choose a mood, then drag the divider to
            compare the photograph with the finished design.
          </p>
          <div className={css.controls} role="group" aria-label="Art direction">
            {directions.map(({ name, color }, i) => (
              <button type="button" key={name} aria-pressed={choice === i} onClick={() => choose(i)}>
                <i aria-hidden="true" style={{ background: color }} />
                {name}
              </button>
            ))}
          </div>
          <div className={css.formats} role="group" aria-label="Campaign format">
            <button type="button" aria-pressed={!story} onClick={() => setStory(false)}>
              Website
            </button>
            <button type="button" aria-pressed={story} onClick={() => setStory(true)}>
              Social story
            </button>
          </div>
        </div>

        <div className={motion.mat} data-reveal>
          <div className={motion.poster} data-story={story}>
            <Image
              key={choice}
              className={motion.swap}
              alt=""
              fill
              sizes="(min-width:900px) 600px,90vw"
              src={`/home/studio/p${choice}.webp`}
            />
            <div className={motion.finish} style={{ clipPath: `inset(0 0 0 ${position}%)` }}>
              <b>RIDGELINE</b>
              <strong aria-live="polite">{direction.line}</strong>
            </div>
            <span aria-hidden="true" className={motion.divider} style={{ left: position + "%" }} />
            <input
              aria-label="Compare original photo and campaign"
              type="range"
              value={position}
              onChange={(e) => setPosition(e.target.valueAsNumber)}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
