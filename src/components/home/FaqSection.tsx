import Link from "@/components/layout/PublicRouteLink";
import { ArrowRight } from "lucide-react";

const faqs = [
    {
        question: "What work can ADM take on?",
        answer:
            "ADM can help with digital products, marketing, applied AI and data. The right scope depends on the problem, existing systems and the decisions a team needs to make.",
    },
    {
        question: "How should a conversation begin?",
        answer:
            "Describe the goal, the people involved, any existing systems and the constraints that matter. A consultation can help clarify the next useful step.",
    },
    {
        question: "Can ADM work with an existing product?",
        answer:
            "An engagement can include an existing website, application or integration. The available work depends on the system, documentation and the project requirements.",
    },
    {
        question: "How are AI projects approached?",
        answer:
            "The task, information sources, risks and human review points should be clear before a system is built. AI outputs can be incomplete or incorrect, so suitable oversight matters.",
    },
] as const;

export default function FaqSection() {
    return (
        <section className="public-section">
            <div className="public-container">
                <div className="public-section-heading">
                    <p className="public-kicker">FAQ</p>
                    <h2>Questions to ask before a project begins.</h2>
                    <p>
                        A clear brief starts with the problem, the people
                        involved and the limits of the current situation.
                    </p>
                </div>

                <div className="public-faq-list">
                    {faqs.map((faq) => (
                        <details key={faq.question}>
                            <summary>
                                <h3>{faq.question}</h3>
                                <span aria-hidden="true">+</span>
                            </summary>
                            <div>
                                <p>{faq.answer}</p>
                            </div>
                        </details>
                    ))}
                </div>

                <Link href="/faqs" className="public-button-secondary">
                    View all FAQs
                    <ArrowRight aria-hidden="true" size={17} />
                </Link>
            </div>
        </section>
    );
}
