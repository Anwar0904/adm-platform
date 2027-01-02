import Link from "@/components/layout/PublicRouteLink";
import { connectDB } from "@/lib/db";
import PublicContentService from "@/services/public-content.service";
import ui from "./editorial.module.css";

const guide = [
  [
    "What can I bring to ADM?",
    "A new product idea, a website that is hard to use, a campaign that needs a clearer audience or a process that takes too long.",
  ],
  [
    "What if I don’t know which service I need?",
    "Tell us what someone is trying to do and where they get stuck. A screenshot or a short example can be enough to start.",
  ],
  [
    "How much will the project cost?",
    "The estimate depends on the work involved, the systems we need to connect and the support you need after launch. A budget range helps us prioritize.",
  ],
  [
    "How long will it take?",
    "A single landing page and a booking system have different timelines. Share any fixed date and what absolutely needs to be ready by then.",
  ],
  [
    "Can we keep our existing website?",
    "Yes. Start with a page or a journey that needs attention. We can look at what to keep, what to repair and what might need replacing.",
  ],
  [
    "Where could AI help my team?",
    "Look for repetitive work with a clear way to check the result, such as summarizing incoming requests for a colleague to review.",
  ],
  [
    "How would we work across time zones?",
    "Share your usual working hours and who signs off decisions. We can plan a mix of written updates and calls that fit both teams.",
  ],
  [
    "What happens after launch?",
    "Agree on who handles updates, checks for issues and reviews results. Include any ongoing support you need in the project brief.",
  ],
];

export default async function FaqSection() {
  const result = await connectDB()
    .then(() => PublicContentService.getFAQs({ page: 1, limit: 8 }))
    .catch(() => null);
  const entries = [...(result?.faqs.map(({ question, answer }) => [question, answer]) ?? []), ...guide];
  const questions = entries
    .filter(
      ([q], i) => entries.findIndex(([other]) => other.trim().toLowerCase() === q.trim().toLowerCase()) === i,
    )
    .slice(0, 8);
  return (
    <section className={ui.band} aria-labelledby="questions-heading">
      <div className={`${ui.wrap} ${ui.split}`}>
        <div>
          <span className={ui.label}>Frequently asked questions</span>
          <h2 id="questions-heading">Before we get started.</h2>
          <Link className={ui.link} href="/faqs">
            View all FAQs <span aria-hidden="true">→</span>
          </Link>
        </div>
        <div className={ui.rows}>
          {questions.map(([question, answer]) => (
            <details key={question}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
