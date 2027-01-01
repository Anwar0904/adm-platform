import Link from "@/components/layout/PublicRouteLink";
import ui from "./editorial.module.css";

export default function PortfolioSection() {
  return (
    <section className={`${ui.band} ${ui.spotlight}`} aria-labelledby="example-heading">
      <div className={`${ui.wrap} ${ui.split} items-center`}>
        <div>
          <span className={ui.label}>A worked example</span>
          <h2 id="example-heading">What happens after someone clicks send?</h2>
          <p>A busy team can lose a good enquiry between an inbox, a spreadsheet and a colleague’s calendar. Here’s how we’d bring those steps together.</p>
          <p>The website captures the request. An assistant drafts a brief for the team to check. The sales lead sees which enquiries still need a reply.</p>
          <Link className={ui.link} href="/consultation">Discuss a workflow <span aria-hidden="true">→</span></Link>
        </div>
        <div className={ui.sheet}>
          <strong className="text-[12px] uppercase tracking-[.14em] text-blue-700">Sample enquiry · Website</strong>
          <blockquote>“We have three locations. Can customers book online and choose their nearest branch?”</blockquote>
          <ol>
            <li><strong>01　Capture the request</strong><p>Online booking · Three locations · Branch selection</p></li>
            <li><strong>02　Suggest a follow-up</strong><p>Do the branches share a calendar or manage availability separately?</p></li>
            <li><strong>03　Assign the next step</strong><p>A project lead reviews the question and replies. The enquiry stays open until then.</p></li>
          </ol>
        </div>
      </div>
    </section>
  );
}
