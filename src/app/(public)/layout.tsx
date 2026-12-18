
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/navbar/Navbar";


export default function PublicLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <>
            <a className="skip-link" href="#main-content">
                Skip to main content
            </a>
            <Navbar />
            <main id="main-content" className="min-h-screen overflow-x-hidden">
                {children}
            </main>
            <Footer />
        </>
    );
}
