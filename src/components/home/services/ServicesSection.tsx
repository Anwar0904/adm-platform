import ui from "../editorial.module.css";
import Image from "next/image";
import Link from "@/components/layout/PublicRouteLink";
import {
  ArrowRight,
  BarChart3,
  Box,
  BrainCircuit,
  Code2,
  Megaphone,
} from "lucide-react";

export type PublicService = {
  _id: string;
  title: string;
  slug: string;
  shortDescription?: string;
  description?: string;
  content?: string;

  icon?: string | null;

  banner?:
  | string
  | {
    _id?: string;
    url?: string;
  }
  | null;

  featuredImage?:
  | string
  | {
    _id?: string;
    url?: string;
  }
  | null;

  features?: {
    title: string;
    description: string;
  }[];

  faqs?: {
    question: string;
    answer: string;
  }[];

  status: string;
  featured?: boolean;
  sortOrder?: number;
};

const capabilities: PublicService[] = [
  {
    _id: "technology",
    title: "Technology",
    slug: "technology",
    shortDescription:
      "Give customers a place to book, buy or manage an account, on the web or in an app.",
    icon: "Code2",
    featuredImage:
      "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80",
    status: "published",
    sortOrder: 1,
  },
  {
    _id: "marketing",
    title: "Marketing",
    slug: "marketing",
    shortDescription:
      "Reach people searching for what you offer, then help them take the next step.",
    icon: "Megaphone",
    featuredImage:
      "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=900&q=80",
    status: "published",
    sortOrder: 2,
  },
  {
    _id: "ai",
    title: "AI",
    slug: "ai",
    shortDescription:
      "Turn a long request into a short brief, with the original message beside it for review.",
    icon: "BrainCircuit",
    featuredImage:
      "https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=900&q=80",
    status: "published",
    sortOrder: 3,
  },
  {
    _id: "data",
    title: "Data",
    slug: "data",
    shortDescription:
      "See which campaigns lead to conversations, proposals and sales in one report.",
    icon: "BarChart3",
    featuredImage:
      "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=900&q=80",
    status: "published",
    sortOrder: 4,
  },
];

const examples: Record<string, string[]> = {
  technology: ["Web development", "Mobile apps", "UX design", "API integration"],
  marketing: ["Search optimization", "Paid media", "Social campaigns", "Content strategy"],
  ai: ["AI assistants", "Document search", "Workflow automation", "Model integration"],
  data: ["Business intelligence", "Data pipelines", "Analytics", "Reporting"],
};

const capabilityIcons: Record<string, typeof Box> = {
  BarChart3,
  BrainCircuit,
  Code2,
  Megaphone,
};

function mediaUrl(
  value:
    | PublicService["banner"]
    | PublicService["featuredImage"]
) {
  if (!value) return null;

  if (typeof value === "string") {
    return value;
  }

  return value.url ?? null;
}

export default function ServicesSection() {
  return (
    <section aria-labelledby="capabilities-title" className={`${ui.band} bg-gradient-to-b from-[#081420] to-[#0b1d33]`}>
      <div className={ui.wrap}>
        <div className="mb-9 text-center">
          <span className={ui.label}>Our capabilities</span>
          <h2 id="capabilities-title">Technology, Marketing, <span className="whitespace-nowrap text-cyan-300">AI &amp; Data</span></h2>
        </div>
        <div className={ui.cards}>
          {capabilities.map(service => {
            const Icon = capabilityIcons[service.icon ?? ""] ?? Box;
            const image = mediaUrl(service.featuredImage);
            return (
              <article key={service.slug} id={service.slug} data-reveal className={ui.capability}>
                {image && (
                  <div className={ui.photo}>
                    <Image src={image} alt="" fill sizes="(max-width: 559px) 72px, (max-width: 959px) 185px, 176px" className="object-cover" />
                  </div>
                )}
                <h3><Icon aria-hidden="true" size={21} strokeWidth={1.7} />{service.title}</h3>
                <p>{service.shortDescription}</p>
                <ul>{examples[service.slug].map(item => <li key={item}>{item}</li>)}</ul>
                <Link className={ui.cardLink} href={`/services/${service.slug}`}>
                  Explore {service.title} services <ArrowRight aria-hidden="true" size={17} />
                </Link>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
