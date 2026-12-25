"use client";

import Link from "@/components/layout/PublicRouteLink";
import { ArrowRight } from "lucide-react";
import { useState } from "react";

const capabilities = [
    {
        id: "technology",
        number: "01",
        name: "Technology",
        description:
            "Plan and build websites, software, mobile applications and integrations around the way your organization works.",
        services: [
            "Websites and web applications",
            "Software and digital platforms",
            "Mobile applications",
            "UI/UX and integrations",
        ],
    },
    {
        id: "marketing",
        number: "02",
        name: "Marketing",
        description:
            "Connect search, paid media, social channels and content to the audiences and goals that matter.",
        services: [
            "Search engine optimization",
            "Paid media",
            "Social media marketing",
            "Content and campaign strategy",
        ],
    },
    {
        id: "ai",
        number: "03",
        name: "AI",
        description:
            "Explore practical assistants, workflow automation and language-model integrations with human oversight.",
        services: [
            "AI applications and assistants",
            "Workflow automation",
            "Language-model integrations",
            "AI-enabled business processes",
        ],
    },
    {
        id: "data",
        number: "04",
        name: "Data",
        description:
            "Turn available information into clearer reporting, analysis and decisions for your teams.",
        services: [
            "Business intelligence",
            "Data analytics",
            "Reporting and visualization",
            "Data strategy",
        ],
    },
] as const;

export default function Hero() {
    const [selectedId, setSelectedId] = useState("technology");
    const selected =
        capabilities.find((capability) => capability.id === selectedId) ??
        capabilities[0];

    return (
        <section className="public-hero">
            <div className="public-container public-grid">
                <div className="public-hero-copy">
                    <h1>
                        Digital products, campaigns and decisions built around
                        your organization.
                    </h1>
                    <p>
                        ADM helps organizations build useful digital services,
                        reach the right audiences and make better use of
                        information.
                    </p>
                    <div className="public-hero-actions">
                        <Link
                            href="/consultation"
                            className="public-button"
                        >
                            Request a consultation
                            <ArrowRight aria-hidden="true" size={17} />
                        </Link>
                        <Link
                            href="/services"
                            className="public-button-secondary"
                        >
                            See our services
                        </Link>
                    </div>
                </div>

                <div className="public-plot-panel">
                    <div className="public-plot-heading">
                        <h2>Choose a capability</h2>
                        <p>Select a plot to see the work ADM can do.</p>
                    </div>

                    <div
                        className="public-plot-map"
                        aria-label="ADM capability plots"
                    >
                        {capabilities.map((capability) => (
                            <button
                                key={capability.id}
                                type="button"
                                aria-pressed={selectedId === capability.id}
                                aria-controls="selected-plot-detail"
                                className={`public-plot public-plot-${capability.id}`}
                                onClick={() => setSelectedId(capability.id)}
                            >
                                <span className="public-plot-number">
                                    {capability.number}
                                </span>
                                <span className="public-plot-name">
                                    {capability.name}
                                </span>
                            </button>
                        ))}
                    </div>

                    <div className="public-plot-list">
                        {capabilities.map((capability) => (
                            <button
                                key={capability.id}
                                type="button"
                                aria-pressed={selectedId === capability.id}
                                aria-controls="selected-plot-detail"
                                onClick={() => setSelectedId(capability.id)}
                            >
                                <span>
                                    {capability.number} {capability.name}
                                </span>
                                <ArrowRight aria-hidden="true" size={17} />
                            </button>
                        ))}
                    </div>

                    <div
                        id="selected-plot-detail"
                        className="public-plot-detail"
                        aria-live="polite"
                    >
                        <h3>{selected.name}</h3>
                        <p>{selected.description}</p>
                        <ul>
                            {selected.services.map((service) => (
                                <li key={service}>
                                    <Link
                                        href={`/services/${selected.id}`}
                                    >
                                        {service}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </div>
        </section>
    );
}
