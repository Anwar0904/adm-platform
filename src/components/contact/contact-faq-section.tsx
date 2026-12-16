"use client";

import { useMemo, useState } from "react";

import { motion, AnimatePresence } from "framer-motion";

import {
    Search,
    ChevronDown,
    HelpCircle,
} from "lucide-react";

const faqs = [
    {
        category: "General",
        question: "What should I include in an inquiry?",
        answer:
            "Share the challenge you are exploring, the people or systems involved, and any constraints that would help frame a useful conversation.",
    },
    {
        category: "Engagements",
        question: "Can you work with international clients?",
        answer:
            "Meeting format and working arrangements can be discussed when the project context and participants are known.",
    },
    {
        category: "Pricing",
        question: "Do you provide fixed-price quotations?",
        answer:
            "Cost and timing depend on the project scope and constraints. Share the requirements you know so these can be discussed in context.",
    },
    {
        category: "Development",
        question: "Which technologies do you specialize in?",
        answer:
            "ADM's public capabilities are Technology, Marketing, AI and Data. Specific tools and platforms depend on the needs and constraints of each project.",
    },
    {
        category: "Support",
        question: "Do you provide post-launch support?",
        answer:
            "If ongoing support is relevant, include it in your inquiry so scope and options can be discussed.",
    },
    {
        category: "Consultation",
        question: "How do I request a consultation?",
        answer:
            "Use the consultation request form to share your goals and questions. You can ask about scope, scheduling and any applicable fees before confirming.",
    },
];

export default function ContactFAQSection() {
    const [search, setSearch] = useState("");

    const [active, setActive] = useState<number | null>(0);

    const filteredFAQs = useMemo(() => {
        return faqs.filter((faq) =>
            (
                faq.question +
                faq.answer +
                faq.category
            )
                .toLowerCase()
                .includes(search.toLowerCase())
        );
    }, [search]);

    return (
        <section className="relative overflow-hidden bg-slate-950 py-24 lg:py-32">
            <div className="absolute inset-0 -z-10 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950" />

            <div className="container mx-auto px-4 lg:px-8">
                {/* Heading */}

                <div className="mx-auto max-w-3xl text-center">
                    <span className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/10 px-5 py-2 text-sm font-semibold text-blue-200">
                        <HelpCircle size={16} />
                        Frequently Asked Questions
                    </span>

                    <h2 className="mt-6 text-4xl font-black text-white lg:text-6xl">
                        Questions?
                        <span className="block bg-gradient-to-r from-blue-300 to-cyan-300 bg-clip-text text-transparent">
                            We&apos;ve Got Answers
                        </span>
                    </h2>

                    <p className="mt-6 text-lg leading-9 text-slate-300">
                        Find quick answers about our process, pricing and collaboration.
                    </p>
                </div>

                {/* Search */}

                <div className="mx-auto mt-14 max-w-2xl">
                    <div className="relative">
                        <Search
                            className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400"
                            size={20}
                        />

                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search questions..."
                            className="h-16 w-full rounded-2xl border border-slate-700 bg-slate-900/80 pl-14 pr-5 text-white shadow-sm outline-none transition focus:border-blue-400"
                        />
                    </div>
                </div>

                {/* FAQ */}

                <div className="mx-auto mt-16 max-w-4xl space-y-5">
                    {filteredFAQs.map((faq, index) => {
                        const opened = active === index;

                        return (
                            <motion.div
                                key={faq.question}
                                layout
                                className="overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/70 shadow-sm"
                            >
                                <button
                                    onClick={() =>
                                        setActive(
                                            opened ? null : index
                                        )
                                    }
                                    className="flex w-full items-center justify-between gap-6 p-8 text-left"
                                >
                                    <div>
                                        <span className="rounded-full border border-blue-400/30 bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-200">
                                            {faq.category}
                                        </span>

                                        <h3 className="mt-4 text-xl font-bold text-white">{faq.question}</h3>
                                    </div>

                                    <motion.div
                                        animate={{
                                            rotate: opened
                                                ? 180
                                                : 0,
                                        }}
                                    >
                                        <ChevronDown />
                                    </motion.div>
                                </button>

                                <AnimatePresence>
                                    {opened && (
                                        <motion.div
                                            initial={{
                                                opacity: 0,
                                                height: 0,
                                            }}
                                            animate={{
                                                opacity: 1,
                                                height: "auto",
                                            }}
                                            exit={{
                                                opacity: 0,
                                                height: 0,
                                            }}
                                            transition={{
                                                duration: 0.25,
                                            }}
                                        >
                                            <div className="border-t border-slate-800 px-8 pb-8 pt-6 leading-8 text-slate-300">
                                                {faq.answer}
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </motion.div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
