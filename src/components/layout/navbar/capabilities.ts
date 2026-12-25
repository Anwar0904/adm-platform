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

export type CapabilityGroup = "core" | "specialized";
export type CapabilityAvailability = "active" | "coming-soon";

export type CapabilityMenuEntry = {
    id: string;
    title: string;
    description: string;
    icon: LucideIcon;
    group: CapabilityGroup;
    displayOrder: number;
    availability: CapabilityAvailability;
    href?: string;
};

export const capabilityMenuEntries = ([
    { id: "technology", title: "Technology", description: "Web, mobile & software", icon: Code2, group: "core", displayOrder: 1, availability: "active", href: "/services/technology" },
    { id: "marketing", title: "Marketing", description: "SEO, advertising & growth", icon: Megaphone, group: "core", displayOrder: 2, availability: "active", href: "/services/marketing" },
    { id: "artificial-intelligence", title: "Artificial Intelligence", description: "AI agents & automation", icon: BrainCircuit, group: "core", displayOrder: 3, availability: "active", href: "/services/ai" },
    { id: "data-intelligence", title: "Data & Intelligence", description: "Analytics & business intelligence", icon: ChartNoAxesCombined, group: "core", displayOrder: 4, availability: "active", href: "/services/data" },
    { id: "enterprise-solutions", title: "Enterprise Solutions", description: "Business systems & integration", icon: Building2, group: "specialized", displayOrder: 5, availability: "coming-soon" },
    { id: "media-creative", title: "Media & Creative", description: "Branding, design & production", icon: Clapperboard, group: "specialized", displayOrder: 6, availability: "coming-soon" },
    { id: "cloud-cybersecurity", title: "Cloud & Cybersecurity", description: "Infrastructure & protection", icon: ShieldCheck, group: "specialized", displayOrder: 7, availability: "coming-soon" },
    { id: "digital-commerce", title: "Digital Commerce", description: "Online stores & marketplaces", icon: ShoppingBag, group: "specialized", displayOrder: 8, availability: "coming-soon" },
    { id: "marketing-technology", title: "Marketing Technology", description: "CRM & marketing automation", icon: Workflow, group: "specialized", displayOrder: 9, availability: "coming-soon" },
    { id: "research-innovation", title: "Research & Innovation", description: "Research, strategy & advisory", icon: Lightbulb, group: "specialized", displayOrder: 10, availability: "coming-soon" },
] satisfies CapabilityMenuEntry[]).sort((a, b) => a.displayOrder - b.displayOrder);

export const coreCapabilities = capabilityMenuEntries.filter((entry) => entry.group === "core");
export const specializedSolutions = capabilityMenuEntries.filter((entry) => entry.group === "specialized");
