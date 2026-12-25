
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/navbar/Navbar";
import { Bricolage_Grotesque, Source_Sans_3 } from "next/font/google";
import "./public-theme.css";

const headingFont = Bricolage_Grotesque({
    subsets: ["latin"],
    variable: "--font-heading",
    display: "swap",
});

const bodyFont = Source_Sans_3({
    subsets: ["latin"],
    variable: "--font-body",
    display: "swap",
});

export default function PublicLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div className={`${headingFont.variable} ${bodyFont.variable} public-site`}>
            <a className="skip-link" href="#main-content">
                Skip to main content
            </a>
            <Navbar />
            <main id="main-content" className="min-h-screen">
                {children}
            </main>
            <Footer />
        </div>
    );
}
