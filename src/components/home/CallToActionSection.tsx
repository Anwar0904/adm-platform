"use client";
import motion from "./studio.module.css";
import Link from "@/components/layout/PublicRouteLink";
import ui from "./editorial.module.css";

export default function CallToActionSection() {
  return (
    <section
      id="home-consultation"
      onPointerMove={(event) => {
        if (event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches)
          return;
        const el = event.currentTarget,
          box = el.getBoundingClientRect();
        el.style.setProperty("--spot", event.clientX - box.left + "px " + (event.clientY - box.top) + "px");
      }}
      className={`${ui.band} ${motion.cta} text-center`}
    >
      <div aria-hidden="true" className={motion.grid} />
      <h2>Let’s build what’s next.</h2>
      <p className="mx-auto">Tell us what you’re working on and where you need a hand.</p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-6">
        <Link
          className="rounded-xl bg-blue-600 px-7 py-4 font-semibold text-white hover:bg-blue-700"
          href="/consultation"
        >
          Request a consultation
        </Link>
        <Link
          className="inline-flex min-h-14 items-center rounded-xl border border-white/30 px-6 font-semibold"
          href="/contact"
        >
          Contact our team
        </Link>
      </div>
    </section>
  );
}
