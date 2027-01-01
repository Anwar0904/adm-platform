import motion from "./studio.module.css";
import Link from "@/components/layout/PublicRouteLink";
import ui from "./editorial.module.css";

export default function CallToActionSection() {
  return (
    <section id="home-consultation" className={`${ui.band} ${motion.cta} text-center`}>
      <div aria-hidden="true" className={motion.grid} />
      <h2>Let’s discuss your project.</h2>
      <p className="mx-auto">Tell us what you’re building or show us where things get difficult. A few sentences are enough to start.</p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-6">
        <Link className="rounded-xl bg-blue-600 px-7 py-4 font-semibold text-white hover:bg-blue-700" href="/consultation">Request a consultation</Link>
        <Link className="inline-flex min-h-12 items-center gap-2 font-semibold" href="/contact">Contact our team <span aria-hidden="true">→</span></Link>
      </div>
    </section>
  );
}
