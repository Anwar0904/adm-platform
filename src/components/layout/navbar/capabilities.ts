import {
    BrainCircuit,
    Building2,
    ChartNoAxesCombined,
    Clapperboard,
    Code2,
    Lightbulb,
    Megaphone,
    ShieldCheck,
    ShoppingBag,
    Workflow,
    type LucideIcon,
} from "lucide-react";

export type CapabilityMenuEntry = {
    id: string;
    title: string;
    icon: LucideIcon;
    href: string;
    routeReady: boolean;
    overview?: string;
};

export const capabilityMenuEntries = [
    {
        id: "technology",
        title: "Technology",
        icon: Code2,
        href: "/services/technology",
        routeReady: true,
    },
    {
        id: "marketing",
        title: "Marketing",
        icon: Megaphone,
        href: "/services/marketing",
        routeReady: true,
    },
    {
        id: "artificial-intelligence",
        title: "Artificial Intelligence",
        icon: BrainCircuit,
        href: "/services/ai",
        routeReady: true,
    },
    {
        id: "data-intelligence",
        title: "Data & Intelligence",
        icon: ChartNoAxesCombined,
        href: "/services/data",
        routeReady: true,
    },
    {
        id: "marketing-technology",
        title: "Marketing Technology & Automation",
        icon: Workflow,
        href: "/services/marketing-technology",
        routeReady: false,
        overview: "Customer platforms, campaign systems, and marketing automation workflows.",
    },
    {
        id: "enterprise-solutions",
        title: "Enterprise Solutions",
        icon: Building2,
        href: "/services/enterprise-solutions",
        routeReady: false,
        overview: "Enterprise applications, connected business systems, and platform integration.",
    },
    {
        id: "media-creative",
        title: "Media & Creative",
        icon: Clapperboard,
        href: "/services/media-creative",
        routeReady: false,
        overview: "Brand identity, visual design, and creative content for digital experiences.",
    },
    {
        id: "cloud-cybersecurity",
        title: "Cloud & Cybersecurity",
        icon: ShieldCheck,
        href: "/services/cloud-cybersecurity",
        routeReady: false,
        overview: "Cloud infrastructure, platform resilience, and cybersecurity practices.",
    },
    {
        id: "digital-commerce",
        title: "Digital Commerce",
        icon: ShoppingBag,
        href: "/services/ecommerce",
        routeReady: false,
        overview: "Commerce platforms and digital storefronts for online customer journeys.",
    },
    {
        id: "research-innovation",
        title: "Research & Innovation",
        icon: Lightbulb,
        href: "/services/research-innovation",
        routeReady: false,
        overview: "Research and strategy to explore opportunities, technologies, and new ideas.",
    },
] satisfies CapabilityMenuEntry[];

export const capabilityColumns = [
    capabilityMenuEntries.slice(0, 5),
    capabilityMenuEntries.slice(5),
] as const;
