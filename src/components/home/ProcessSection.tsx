import ui from "./editorial.module.css";

const steps = [
  ["Discover", "We agree on the problem, who it affects and how we’ll know we’ve solved it. You get a brief everyone can refer to."],
  ["Design", "Try the key screens in a prototype and tell us what feels awkward while changes are still inexpensive."],
  ["Develop", "Review working features as they take shape, including the handoffs between your site and existing tools."],
  ["Deploy", "Check the journeys customers depend on, agree on a release plan and walk through the controls your team will use."],
  ["Improve", "Compare real usage with the original brief. Choose the next change based on where people still need help."],
];

export default function ProcessSection() {
  return (
    <section className={ui.band} aria-labelledby="process-heading">
      <div className={`${ui.wrap} ${ui.split}`}>
        <div>
          <span className={ui.label}>Why Arazi Digital Media</span>
          <h2 id="process-heading">One brief, from first sketch to launch.</h2>
          <p>When a campaign brings someone to a booking page, the ad, the form and the confirmation email all have to make the same promise. We plan them together.</p>
          <p>You can review the journey yourself, see what changed and decide what matters for the next release.</p>
        </div>
        <div>
          <h3 className="mb-6">How we work</h3>
          <ol className={ui.rows}>
            {steps.map(([step, detail], i) => (
              <li key={step} className="flex gap-5">
                <span className="shrink-0 whitespace-nowrap tabular-nums text-cyan-300" aria-hidden="true">0{i + 1}</span>
                <div><strong className="text-[19px]">{step}</strong><p>{detail}</p></div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

export function Technology() {
  return (
    <section className={`${ui.band} bg-slate-950`} aria-labelledby="tools-heading">
      <div className={ui.wrap}>
        <span className={ui.label}>Technology in practice</span>
        <h2 id="tools-heading">A look inside this website.</h2>
        <div className="mt-10 grid gap-9 md:grid-cols-3">
          {[
            ["The pages you read", "Next.js and React let us serve the page content first and add interaction where you need it, like the navigation menu."],
            ["The stories we publish", "Our editors manage services, articles and team profiles in a content library backed by MongoDB."],
            ["The enquiry you send", "We save the enquiry before sending email through Resend. If email is delayed, the team can still find your message."],
          ].map(([title, detail]) => <div data-reveal key={title} className="border-t border-white/20 pt-6"><h3>{title}</h3><p>{detail}</p></div>)}
        </div>
      </div>
    </section>
  );
}
