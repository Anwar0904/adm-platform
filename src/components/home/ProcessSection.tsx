const steps = [
    {
        title: "Discover",
        description:
            "Clarify the problem, goals, users and constraints before work begins.",
    },
    {
        title: "Define",
        description:
            "Agree on priorities, scope and the decisions the project needs to support.",
    },
    {
        title: "Design",
        description:
            "Map the experience and review the important screens and flows.",
    },
    {
        title: "Build",
        description:
            "Implement, test and review the work in small, visible increments.",
    },
    {
        title: "Launch",
        description:
            "Deploy, monitor the release and plan the next improvement.",
    },
] as const;

export default function ProcessSection() {
    return (
        <section className="public-section">
            <div className="public-container">
                <div className="public-section-heading">
                    <p className="public-kicker">Process</p>
                    <h2>A clear sequence from question to launch.</h2>
                    <p>
                        The five steps stay visible throughout the work so
                        decisions, review points and responsibilities are easy
                        to follow.
                    </p>
                </div>

                <div className="public-process">
                    {steps.map((step, index) => (
                        <article
                            key={step.title}
                            className="public-process-step"
                        >
                            <span className="public-process-number">
                                {String(index + 1).padStart(2, "0")}
                            </span>
                            <h3>{step.title}</h3>
                            <p>{step.description}</p>
                        </article>
                    ))}
                </div>
            </div>
        </section>
    );
}
