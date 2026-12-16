
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/navbar/Navbar";
import { MotionConfig } from "framer-motion";


export default function PublicLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <>
            <MotionConfig reducedMotion="user">
                <a className="skip-link" href="#main-content">
                    Skip to main content
                </a>
                <Navbar />
                <main id="main-content" className="min-h-screen overflow-x-hidden">
                    {children}
                </main>
                <Footer />
            </MotionConfig>
        </>
    );
}
