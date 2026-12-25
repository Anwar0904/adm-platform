import Link from "@/components/layout/PublicRouteLink";
import { companyContact } from "@/config/company-contact";
import { publicRoutes } from "@/config/site";

const services = [
    { name: "Technology", href: "/services/technology" },
    { name: "Marketing", href: "/services/marketing" },
    { name: "Artificial intelligence", href: "/services/ai" },
    { name: "Data", href: "/services/data" },
];

const company = [
    { name: "Selected work", href: "/portfolio" },
    { name: "Industries", href: "/industries" },
    { name: "Leadership & governance", href: "/about/leadership-governance" },
    { name: "Careers", href: publicRoutes.careers },
    { name: "Insights", href: "/blogs" },
];

export default function Footer() {
    return (
        <footer className="public-footer">
            <div className="public-container public-footer-grid">
                <div className="public-footer-brand">
                    <h2>Arazi Digital Media</h2>
                    <p>
                        Technology, marketing, AI and data capabilities for
                        organizations building useful digital services.
                    </p>
                    {companyContact.socialProfiles.length > 0 && (
                        <div className="public-footer-links">
                            {companyContact.socialProfiles.map((profile) => (
                                <Link key={profile.label} href={profile.href}>
                                    {profile.label}
                                </Link>
                            ))}
                        </div>
                    )}
                </div>

                <div>
                    <h3>Capabilities</h3>
                    <div className="public-footer-links">
                        {services.map((item) => (
                            <Link key={item.href} href={item.href}>
                                {item.name}
                            </Link>
                        ))}
                    </div>
                </div>

                <div>
                    <h3>Company</h3>
                    <div className="public-footer-links">
                        {company.map((item) => (
                            <Link key={item.href} href={item.href}>
                                {item.name}
                            </Link>
                        ))}
                    </div>
                </div>

                <div>
                    <h3>Contact</h3>
                    <div className="public-footer-links">
                        {companyContact.email && (
                            <a href={`mailto:${companyContact.email}`}>
                                {companyContact.email}
                            </a>
                        )}
                        {companyContact.phone && (
                            <a href={`tel:${companyContact.phone}`}>
                                {companyContact.phone}
                            </a>
                        )}
                        {companyContact.address && (
                            <p>{companyContact.address}</p>
                        )}
                        {!companyContact.email && (
                            <Link href="/contact">Use the contact form</Link>
                        )}
                    </div>
                </div>
            </div>

            <div className="public-container public-footer-bottom">
                <p>
                    © {new Date().getFullYear()} Arazi Digital Media.
                </p>
                <div>
                    <Link href="/privacy-policy">Privacy policy</Link>
                    <Link href="/terms">Terms of service</Link>
                    <Link href="/cookies">Cookies</Link>
                </div>
            </div>
        </footer>
    );
}
