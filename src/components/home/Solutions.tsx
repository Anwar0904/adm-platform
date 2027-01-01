import Image from "next/image";
export { default as Goals } from "./BriefBuilder";
import ui from "./editorial.module.css";

const specialties = [
  ["Enterprise Solutions", "Connect orders, customer records and internal approvals across departments."],
  ["Media & Creative", "Give a campaign a consistent look across landing pages, ads and social posts."],
  ["Cloud & Cybersecurity", "Plan hosting, access controls and recovery around the systems your team relies on."],
  ["Digital Commerce", "Make it easier to compare products, check out and follow an order."],
  ["Marketing Technology & Automation", "Connect campaign forms to the right customer record and follow-up sequence."],
  ["Research & Innovation", "Test a product idea with a small prototype before committing to a full build."],
];


export function Specialties() {
  return (
    <section className={ui.band} aria-labelledby="specialties-heading">
      <div className={`${ui.wrap} ${ui.split}`}>
        <div>
          <span className={ui.label}>Specialized solutions</span>
          <h2 id="specialties-heading">When the brief crosses departments.</h2>
          <div data-reveal className="relative mt-8 h-[190px] overflow-hidden rounded-2xl lg:h-[310px]">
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
