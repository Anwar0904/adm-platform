"use client";
import { useState } from "react";
import ui from "../editorial.module.css";
import css from "../interactive.module.css";
import Image from "next/image";
import Link from "@/components/layout/PublicRouteLink";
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
    shortDescription: "Give customers a place to book, buy or manage an account, on the web or in an app.",
    icon: "Code2",
    status: "published",
    sortOrder: 1,
  },
  {
    _id: "marketing",
    title: "Marketing",
    slug: "marketing",
    shortDescription: "Reach people searching for what you offer, then help them take the next step.",
    icon: "Megaphone",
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
    status: "published",
    sortOrder: 3,
  },
  {
    _id: "data",
    title: "Data",
    slug: "data",
    shortDescription: "See which campaigns lead to conversations, proposals and sales in one report.",
    icon: "BarChart3",
    status: "published",
    sortOrder: 4,
  },
];

export default function ServicesSection() {
  const [selected, choose] = useState(0);
  const service = capabilities[selected];
  return (
    <section className={ui.band} aria-labelledby="capabilities-title">
      <div className={`${ui.wrap} ${ui.split} items-center`}>
        <div>
          <span className={ui.label}>Our capabilities</span>
          <h2 id="capabilities-title" className="scroll-mt-32">
            Four disciplines.
            <br />
            One connected approach.
          </h2>
          <div className="mt-8">
            {capabilities.map(({ slug }, i) => (
              <button
                key={slug}
                type="button"
                className={css.row}
                aria-pressed={selected === i}
                onClick={() => choose(i)}
              >
                {["Technology", "Marketing", "Artificial Intelligence", "Data & Intelligence"][i]}
              </button>
            ))}
          </div>
        </div>
        <article key={service.slug} className={css.feature} aria-live="polite">
          <Image
            src={`/home/studio/d${selected}.webp`}
            alt=""
            fill
            sizes="(min-width:900px) 580px, 90vw"
            className="object-cover"
          />
          <div>
            <h3>{service.title}</h3>
            <p>{service.shortDescription}</p>
            <Link className={ui.link} href={`/services/${service.slug}`}>
              Explore {service.title} services
            </Link>
          </div>
        </article>
      </div>
    </section>
  );
}
