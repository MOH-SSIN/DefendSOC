const REASONS = [
    {
        title: "Works with Wazuh",
        description: "Bring alerts and logs from your existing Wazuh setup into a shared queue for your team.",
    },
    {
        title: "Clear workspace roles",
        description: "Give analysts investigation access and keep workspace administration with the people responsible for it.",
    },
    {
        title: "Self-hosted with Docker",
        description: "Run DefendSOC with Docker Compose on your own server or in a local development environment.",
    },
    {
        title: "Context stays with the team",
        description: "Keep alert history, logs, and team discussions in the same workspace so teammates can pick up an investigation.",
    },
];

export default function WhyUsSection() {
    return (
        <section id="why" aria-labelledby="landing-why-title" className="landing-section border-y border-border bg-card-alt/50">
            <div className="landing-container">
                <header className="mb-6 sm:mb-8">
                    <p className="text-sm font-medium text-primary-light">Why DefendSOC</p>
                    <h2 id="landing-why-title" className="mt-2 text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-4xl">
                        Fits the way security teams work
                    </h2>
                </header>

                <ul className="grid gap-x-8 gap-y-5 sm:grid-cols-2 xl:grid-cols-4">
                    {REASONS.map(({ title, description }) => (
                        <li key={title} className="border-t border-border pt-4">
                            <h3 className="text-base font-semibold">{title}</h3>
                            <p className="mt-1.5 max-w-[42ch] text-sm leading-relaxed text-text-muted">{description}</p>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}
