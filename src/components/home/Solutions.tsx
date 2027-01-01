import Image from "next/image";
import Link from "@/components/layout/PublicRouteLink";
import ui from "./editorial.module.css";

const specialties = [
  ["Enterprise Solutions", "Connect orders, customer records and internal approvals across departments."],
  ["Media & Creative", "Give a campaign a consistent look across landing pages, ads and social posts."],
  ["Cloud & Cybersecurity", "Plan hosting, access controls and recovery around the systems your team relies on."],
  ["Digital Commerce", "Make it easier to compare products, check out and follow an order."],
  ["Marketing Technology", "Connect campaign forms to the right customer record and follow-up sequence."],
  ["Research & Innovation", "Test a product idea with a small prototype before committing to a full build."],
];

const goals = [
  ["Launch a product", "Choose one task a customer needs to finish. We can prototype that journey, test it on a phone and use the feedback to scope a first release.", "technology"],
  ["Reach the right customers", "Follow one search from the results page to an enquiry. The wording of the ad, the landing page and the form should all answer the same need.", "marketing"],
  ["Spend less time on repetitive work", "Start with a task someone repeats every morning. Compare a simple rule with an AI-assisted draft, then decide where a person needs to review the result.", "ai"],
  ["Find out what drives sales", "Connect campaign costs to qualified enquiries and completed sales so your team can compare channels using the same definition of a customer.", "data"],
  ["Update a system people still rely on", "Map what must keep working. Move one workflow at a time and plan how to switch back if something goes wrong.", "technology"],
];

export function Specialties() {
  return (
    <section className={ui.band} aria-labelledby="specialties-heading">
      <div className={`${ui.wrap} ${ui.split}`}>
        <div>
          <span className={ui.label}>Specialized solutions</span>
          <h2 id="specialties-heading">When the brief crosses departments.</h2>
          <div className="relative mt-10 aspect-[4/3] overflow-hidden rounded-3xl md:aspect-video lg:aspect-[4/3]">
            <Image src="/home/team.jpeg" alt="" fill sizes="(min-width: 1200px) 500px, (min-width: 900px) 40vw, 90vw" className="object-cover" />
          </div>
        </div>
        <div className={ui.rows}>{specialties.map(([title, detail]) => (
          <div key={title}><h3>{title}</h3><p>{detail}</p></div>
        ))}</div>
      </div>
    </section>
  );
}

export function Goals() {
  return (
    <section className={`${ui.band} bg-slate-950`} aria-labelledby="goals-heading">
      <div className={`${ui.wrap} ${ui.split}`}>
        <div>
          <span className={ui.label}>Start with a goal</span>
          <h2 id="goals-heading">What would you like to change?</h2>
          <p>Choose the question closest to yours to see where we’d start.</p>
        </div>
        <div className={ui.rows}>{goals.map(([title, detail, slug], i) => (
          <details name="project-goals" key={title} open={i === 0}>
            <summary>{title}</summary>
            <p>{detail}</p>
            <Link className={ui.link} href={`/services/${slug}`}>Explore {slug === "ai" ? "AI" : slug} <span aria-hidden="true">→</span></Link>
          </details>
        ))}</div>
      </div>
    </section>
  );
}
