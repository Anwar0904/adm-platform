export interface FAQCategory {
    id: string;
    title: string;
}

export const faqCategories: FAQCategory[] = [
    {
        id: "general",
        title: "General",
    },
    {
        id: "services",
        title: "Services",
    },
    {
        id: "development",
        title: "Development",
    },
    {
        id: "pricing",
        title: "Pricing",
    },
    {
        id: "support",
        title: "Support",
    },
];

export interface FAQ {
    id: string;
    category: string;
    question: string;
    answer: string;
}

export const faqs: FAQ[] = [
    {
        id: "1",
        category: "general",
        question: "What does ADM specialize in?",
        answer:
            "ADM specializes in AI solutions, custom software development, web applications, mobile apps, cloud platforms, UI/UX design, and digital transformation services.",
    },

    {
        id: "2",
        category: "general",
        question: "Who do you work with?",
        answer:
            "Share the organization, audience and constraints involved in your inquiry so ADM can understand the context and discuss fit.",
    },

    {
        id: "3",
        category: "services",
        question: "What services do you provide?",
        answer:
            "Our services include AI development, custom software, websites, mobile applications, cloud solutions, DevOps, branding, UI/UX, and ongoing technical support.",
    },

    {
        id: "4",
        category: "development",
        question: "How long does a project usually take?",
        answer:
            "Timing depends on scope, dependencies and constraints. These can be discussed after the project context is understood.",
    },

    {
        id: "5",
        category: "pricing",
        question: "How is pricing calculated?",
        answer:
            "Pricing depends on project scope, timeline, required technologies, integrations, and long-term maintenance requirements.",
    },

    {
        id: "6",
        category: "support",
        question: "Do you provide maintenance after delivery?",
        answer:
            "If ongoing support is relevant, include it in the inquiry so its scope and availability can be discussed.",
    },

    {
        id: "7",
        category: "support",
        question: "Can I request future enhancements?",
        answer:
            "Future enhancements can be discussed as part of project scope and technical planning.",
    },

    {
        id: "8",
        category: "pricing",
        question: "How do I ask about a consultation?",
        answer:
            "Use the consultation request form to share your goals and ask about scope, scheduling and any applicable fees before confirming.",
    },
];
