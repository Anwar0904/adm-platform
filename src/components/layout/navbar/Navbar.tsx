"use client";

import Link from "@/components/layout/PublicRouteLink";
import Image from "next/image";
import { ArrowRight, ChevronDown, Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { navigation, type NavigationChild } from "./menu";
import { coreCapabilities, specializedSolutions, type CapabilityMenuEntry } from "./capabilities";

function NavLogo({ compact = false }: { compact?: boolean }) {
    return (
        <Link
            href="/"
            prefetch={false}
            className="group flex items-center gap-2"
        >
            <div className="flex items-center gap-2">
                <div className={`brand-gradient relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl shadow-brand transition-all duration-300 group-hover:-translate-y-0.5 ${compact ? "h-6 w-6 sm:h-7 sm:w-7" : "h-7 w-7 sm:h-9 sm:w-9"}`}>
                    <div className="absolute inset-0 bg-white/10" />

                    <Image
                        src="/logo.png"
                        alt="ADM logo"
                        width={36}
                        height={36}
                        className={`relative object-contain ${compact ? "h-5 w-5 sm:h-6 sm:w-6" : "h-7 w-7 sm:h-7 sm:w-7"}`}
                    />
                </div>

                <div className="leading-none">
                    <span className={`font-black tracking-tight text-text transition-all duration-300 ${compact ? "text-base sm:text-base" : "text-lg sm:text-lg"}`}>
                        Arazi{" "}
                        <span className="text-brand-600">Digital Media</span>
                    </span>
                    <p className={`mt-1.5 font-semibold uppercase tracking-[0.18em] text-text-soft transition-all duration-300 ${compact ? "text-[7px]" : "text-[8px] sm:text-[7px]"}`}>
                        Intelligent Digital Solutions
                    </p>
                </div>
            </div>
        </Link>
    );
}

function MegaMenu({
    id,
    items,
    open,
    onNavigate,
}: {
    id: string;
    items: NavigationChild[];
    open: boolean;
    onNavigate?: () => void;
}) {
    return (
        <div
            id={id}
            hidden={!open}
            className="absolute left-1/2 top-full w-[31rem] -translate-x-1/2 rounded-2xl border border-white/10 bg-slate-950/95 p-6 shadow-[0_30px_60px_rgba(2,6,23,0.5)] backdrop-blur-md"
        >
            <div className="grid grid-cols-2 gap-4">
                {items.map((item) => {
                    const Icon = item.icon;

                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            onClick={onNavigate}
                            className="flex gap-4 rounded-xl border border-transparent p-4 transition hover:border-blue-400/30 hover:bg-blue-500/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
                        >
                            {Icon && (
                                <Icon
                                    aria-hidden="true"
                                    className="mt-1 h-5 w-5 shrink-0 text-cyan-300"
                                />
                            )}

                            <div>
                                <h4 className="font-semibold text-white">{item.title}</h4>
                                {item.description && (
                                    <p className="mt-1 text-sm text-slate-300">
                                        {item.description}
                                    </p>
                                )}
                            </div>
                        </Link>
                    );
                })}
            </div>
        </div>
    );
}

function CapabilityEntry({ item, onNavigate, mobile = false, featured = false }: { item: CapabilityMenuEntry; onNavigate?: () => void; mobile?: boolean; featured?: boolean }) {
    const Icon = item.icon;
    const content = (
        <>
            <Icon aria-hidden="true" className="mt-0.5 shrink-0 text-cyan-300" size={mobile ? 18 : featured ? 21 : 18} strokeWidth={1.8} />
            <span className="min-w-0 flex-1">
                <span className={`${mobile ? "text-sm" : featured ? "text-[15px]" : "text-sm"} block font-semibold leading-5 text-white`}>{item.title}</span>
                <span className={`${mobile ? "mt-1" : "mt-0.5"} block text-[13px] leading-5 text-slate-300`}>{item.description}</span>
            </span>
            {item.availability === "active" && <ChevronDown aria-hidden="true" className="-rotate-90 shrink-0 text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:text-cyan-300" size={15} />}
        </>
    );

    if (!item.href || item.availability !== "active") {
        return <div className={`${mobile ? "min-h-14" : "min-h-12"} flex items-start gap-3 rounded-lg px-2.5 py-2.5`}>{content}</div>;
    }

    return (
        <Link
            href={item.href}
            prefetch={false}
            onClick={onNavigate}
            className={`${mobile ? "min-h-14" : featured ? "min-h-[88px]" : "min-h-12"} group flex items-start gap-3 rounded-lg px-2.5 py-2.5 transition-colors duration-150 hover:bg-blue-500/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 ${featured ? "bg-white/[.035]" : ""}`}
        >
            {content}
        </Link>
    );
}

function CapabilitiesMegaMenu({ id, open, onNavigate }: { id: string; open: boolean; onNavigate: () => void }) {
    const allSpecializedUnavailable = !specializedSolutions.some((item: CapabilityMenuEntry) => item.availability === "active");
    return (
        <div
            id={id}
            aria-hidden={!open}
            inert={!open}
            className={`absolute left-1/2 top-full z-[60] hidden max-h-[calc(100dvh-5rem)] w-[min(75rem,calc(100vw-2rem))] -translate-x-1/2 overflow-y-auto rounded-[18px] border border-cyan-200/15 bg-slate-950 p-5 shadow-[0_28px_65px_rgba(2,6,23,0.58)] transition-[opacity,transform] duration-180 ease-out sm:p-6 lg:block lg:p-7 ${open ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-1 opacity-0"} motion-reduce:transition-none`}
        >
            <section aria-labelledby={`${id}-core-heading`}>
                <h2 id={`${id}-core-heading`} className="mb-3 px-2.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-cyan-300">Core Capabilities</h2>
                <div className="grid grid-cols-2 gap-2 xl:grid-cols-4 xl:gap-3">
                    {coreCapabilities.map((item) => <CapabilityEntry key={item.id} item={item} onNavigate={onNavigate} featured />)}
                </div>
            </section>
            <section aria-labelledby={`${id}-specialized-heading`} className="mt-5 border-t border-white/10 pt-4">
                <div className="mb-2 flex items-center gap-3 px-2.5">
                    <h2 id={`${id}-specialized-heading`} className="text-[11px] font-semibold uppercase tracking-[0.16em] text-cyan-300">Specialized Solutions</h2>
                    {allSpecializedUnavailable && <span className="text-[11px] text-slate-400">Coming soon</span>}
                </div>
                <div className="grid grid-cols-2 gap-x-5 gap-y-1 xl:grid-cols-3 xl:gap-x-7">
                    {specializedSolutions.map((item) => <CapabilityEntry key={item.id} item={item} onNavigate={onNavigate} />)}
                </div>
            </section>
            <div className="mt-3 flex min-h-[54px] items-center justify-between gap-3 border-t border-white/10 px-2.5">
                <Link href="/services" prefetch={false} onClick={onNavigate} className="group inline-flex min-h-11 items-center gap-2 rounded-md text-sm font-semibold text-white transition-colors hover:text-cyan-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300 motion-reduce:transition-none">
                    Explore All Services <ArrowRight aria-hidden="true" size={16} className="text-cyan-300 transition-transform group-hover:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0" />
                </Link>
                <Link href="/consultation" prefetch={false} onClick={onNavigate} className="group inline-flex min-h-11 items-center gap-2 rounded-md text-sm font-semibold text-white transition-colors hover:text-cyan-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300 motion-reduce:transition-none">
                    Discuss Your Project <ArrowRight aria-hidden="true" size={16} className="text-cyan-300 transition-transform group-hover:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0" />
                </Link>
            </div>
        </div>
    );
}

function MobileCapabilitiesContent({ id, onNavigate }: { id: string; onNavigate: () => void }) {
    const [specializedOpen, setSpecializedOpen] = useState(false);
    const allSpecializedUnavailable = !specializedSolutions.some((item: CapabilityMenuEntry) => item.availability === "active");
    return (
        <div id={id} className="ml-3 mt-1 border-l border-white/10 pl-3">
            <h3 className="px-3 pb-2 pt-3 text-[11px] font-semibold uppercase tracking-[0.15em] text-cyan-300">Core Capabilities</h3>
            <div className="grid gap-1 sm:grid-cols-2">
                {coreCapabilities.map((item) => <CapabilityEntry key={item.id} item={item} mobile onNavigate={onNavigate} />)}
            </div>
            <button type="button" aria-expanded={specializedOpen} aria-controls={`${id}-specialized`} onClick={() => setSpecializedOpen((value) => !value)} className="mt-2 flex min-h-12 w-full items-center gap-3 rounded-lg px-2.5 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300">
                <ChevronDown aria-hidden="true" className={`text-cyan-300 transition-transform motion-reduce:transition-none ${specializedOpen ? "rotate-180" : ""}`} size={16} />
                <span className="whitespace-nowrap text-[11px] font-semibold uppercase tracking-[0.15em] text-cyan-300">Specialized Solutions</span>
                {allSpecializedUnavailable && <span className="whitespace-nowrap text-[10px] text-slate-400">Coming soon</span>}
            </button>
            <div id={`${id}-specialized`} hidden={!specializedOpen} className="grid gap-1 sm:grid-cols-2">
                {specializedSolutions.map((item) => <CapabilityEntry key={item.id} item={item} mobile onNavigate={onNavigate} />)}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-5 border-t border-white/10 pt-2">
                <Link href="/services" prefetch={false} onClick={onNavigate} className="inline-flex min-h-12 items-center gap-2 rounded-md px-2.5 text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300">Explore All Services <ArrowRight aria-hidden="true" size={16} className="text-cyan-300" /></Link>
                <Link href="/consultation" prefetch={false} onClick={onNavigate} className="inline-flex min-h-12 items-center gap-2 rounded-md px-2.5 text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300">Discuss Your Project <ArrowRight aria-hidden="true" size={16} className="text-cyan-300" /></Link>
            </div>
        </div>
    );
}

export default function Navbar() {
    const [open, setOpen] = useState(false);
    const [aboutOpen, setAboutOpen] = useState(false);
    const [servicesOpen, setServicesOpen] = useState(false);
    const [desktopOpenMenu, setDesktopOpenMenu] = useState<string | null>(null);
    const [scrolled, setScrolled] = useState(false);
    const headerRef = useRef<HTMLElement>(null);
    const desktopCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const pointerOpenedMenu = useRef<string | null>(null);
    const desktopTriggerRefs = useRef<Record<string, HTMLElement | null>>({});
    const mobileTriggerRef = useRef<HTMLButtonElement>(null);
    const mobilePanelRef = useRef<HTMLDivElement>(null);
    const previousBodyOverflow = useRef("");
    const primaryNavigationItem = navigation.find(
        (item) => "primary" in item && item.primary
    );
    const desktopNavigation = navigation.filter(
        (item) => item !== primaryNavigationItem
    );

    useEffect(() => {
        const onScroll = () => {
            setScrolled(window.scrollY > 18);
        };

        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });

        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    useEffect(() => {
        if (!desktopOpenMenu) return;
        const onPointerDown = (event: PointerEvent) => {
            if (!headerRef.current?.contains(event.target as Node)) {
                pointerOpenedMenu.current = null;
                setDesktopOpenMenu(null);
            }
        };
        document.addEventListener("pointerdown", onPointerDown);
        return () => document.removeEventListener("pointerdown", onPointerDown);
    }, [desktopOpenMenu]);

    useEffect(() => () => {
        if (desktopCloseTimer.current) clearTimeout(desktopCloseTimer.current);
    }, []);

    const closeMenu = () => {
        setOpen(false);
        setAboutOpen(false);
        setServicesOpen(false);
    };

    const closeMobileMenu = () => {
        closeMenu();
        mobileTriggerRef.current?.focus();
    };

    useEffect(() => {
        if (!open) return;

        previousBodyOverflow.current = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        return () => {
            document.body.style.overflow = previousBodyOverflow.current;
        };
    }, [open]);

    useEffect(() => {
        if (!open) return;

        const panel = mobilePanelRef.current;
        if (!panel) return;

        const getFocusableElements = () =>
            Array.from(
                panel.querySelectorAll<HTMLElement>(
                    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
                )
            ).filter((element) => element.getClientRects().length > 0);

        const focusableElements = getFocusableElements();
        focusableElements[0]?.focus();

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                event.preventDefault();
                setOpen(false);
                setAboutOpen(false);
                setServicesOpen(false);
                mobileTriggerRef.current?.focus();
                return;
            }

            if (event.key !== "Tab") return;

            const elements = getFocusableElements();
            const first = elements[0];
            const last = elements.at(-1);
            if (!first || !last) return;

            if (event.shiftKey && (document.activeElement === first || !panel.contains(document.activeElement))) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && (document.activeElement === last || !panel.contains(document.activeElement))) {
                event.preventDefault();
                first.focus();
            }
        };

        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    }, [open]);

    return (
        <header
            ref={headerRef}
            onMouseEnter={() => { if (desktopCloseTimer.current) clearTimeout(desktopCloseTimer.current); }}
            onMouseLeave={() => {
                if (desktopOpenMenu) {
                    desktopCloseTimer.current = setTimeout(() => {
                        if (!headerRef.current?.contains(document.activeElement)) {
                            pointerOpenedMenu.current = null;
                            setDesktopOpenMenu(null);
                        }
                    }, 140);
                }
            }}
            className={`site-nav sticky top-0 z-50 w-full bg-slate-950/60 transition-all duration-300 ${scrolled ? "shadow-[0_20px_50px_rgba(8,15,30,0.45)] backdrop-blur-md" : "shadow-none"}`}
        >
            <div className={`mx-auto flex w-full max-w-7xl items-center justify-between px-4 transition-all duration-300 sm:px-5 lg:px-8 ${scrolled ? "h-13 sm:h-16 lg:h-16" : "h-18 sm:h-14 lg:h-18"}`}>
                <div className="shrink-0">
                    <NavLogo compact={scrolled} />
                </div>

                <nav
                    aria-label="Main navigation"
                    className="hidden items-center gap-5 lg:flex xl:gap-7"
                >
                    {desktopNavigation.map((item) => {
                        const hasMegaMenu = item.mega === true;
                        const submenuId = `desktop-${item.title
                            .toLowerCase()
                            .replace(/[^a-z0-9]+/g, "-")}-submenu`;
                        const submenuOpen = desktopOpenMenu === item.title;

                        return (
                            <div
                                key={item.title}
                                className="group relative flex h-20 items-center"
                                onMouseEnter={() => {
                                    if (desktopCloseTimer.current) clearTimeout(desktopCloseTimer.current);
                                    if (hasMegaMenu) {
                                        pointerOpenedMenu.current = item.title;
                                        setDesktopOpenMenu(item.title);
                                    }
                                }}
                                onMouseLeave={(event) => {
                                    if (
                                        !hasMegaMenu ||
                                        event.currentTarget.contains(document.activeElement) ||
                                        (item.title === "Capabilities" && event.relatedTarget instanceof Node && document.getElementById("desktop-capabilities-submenu")?.contains(event.relatedTarget))
                                    ) {
                                        return;
                                    }

                                    desktopCloseTimer.current = setTimeout(() => {
                                        pointerOpenedMenu.current = null;
                                        setDesktopOpenMenu((activeMenu) => activeMenu === item.title ? null : activeMenu);
                                    }, 140);
                                }}
                                onBlur={(event) => {
                                    const nextTarget = event.relatedTarget;

                                    if (
                                        !hasMegaMenu ||
                                        (nextTarget instanceof Node &&
                                            event.currentTarget.contains(nextTarget))
                                    ) {
                                        return;
                                    }

                                    setDesktopOpenMenu((activeMenu) =>
                                        activeMenu === item.title ? null : activeMenu
                                    );
                                }}
                                onKeyDown={(event) => {
                                    if (
                                        !hasMegaMenu ||
                                        event.key !== "Escape" ||
                                        desktopOpenMenu !== item.title
                                    ) {
                                        return;
                                    }

                                    event.preventDefault();
                                    pointerOpenedMenu.current = null;
                                    setDesktopOpenMenu(null);
                                    const trigger = desktopTriggerRefs.current[item.title];

                                    if (trigger && document.activeElement !== trigger) {
                                        trigger.focus();
                                    }
                                }}
                            >
                                {hasMegaMenu ? (
                                    <>
                                        <button
                                            ref={(element) => { desktopTriggerRefs.current[item.title] = element; }}
                                            type="button"
                                            aria-expanded={submenuOpen}
                                            aria-controls={submenuId}
                                            onClick={() => {
                                                if (pointerOpenedMenu.current === item.title) {
                                                    pointerOpenedMenu.current = null;
                                                    setDesktopOpenMenu(item.title);
                                                } else {
                                                    setDesktopOpenMenu((active) => active === item.title ? null : item.title);
                                                }
                                            }}
                                            className="site-nav-link flex items-center gap-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300"
                                        >
                                            <span>{item.title}</span>
                                            <ChevronDown aria-hidden="true" size={15} strokeWidth={2} className={`transition-transform duration-200 ${submenuOpen ? "rotate-180" : ""}`} />
                                        </button>
                                        {item.title !== "Capabilities" && (
                                            <MegaMenu id={submenuId} items={item.items} open={submenuOpen} onNavigate={() => { pointerOpenedMenu.current = null; setDesktopOpenMenu(null); }} />
                                        )}
                                    </>
                                ) : (
                                    <Link
                                        href={item.href}
                                        className={
                                            item.primary
                                                ? "site-button-primary inline-flex focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300 xl:px-5 xl:py-2.5"
                                                : "site-nav-link focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300"
                                        }
                                    >
                                        {item.title}
                                    </Link>
                                )}
                            </div>
                        );
                    })}
                </nav>

                <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                    {primaryNavigationItem && !primaryNavigationItem.mega && (
                        <Link
                            href={primaryNavigationItem.href}
                            className="site-button-primary hidden lg:inline-flex focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300 xl:px-5 xl:py-2.5"
                        >
                            {primaryNavigationItem.title}
                        </Link>
                    )}

                    <button
                        ref={mobileTriggerRef}
                        type="button"
                        aria-label={open ? "Close navigation menu" : "Open navigation menu"}
                        aria-expanded={open}
                        onClick={() => (open ? closeMenu() : setOpen(true))}
                        className={`${open ? "z-40" : "z-[70]"} relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-text shadow-sm transition hover:bg-surface-alt focus:outline-none focus:ring-2 focus:ring-brand-500/20 lg:hidden`}
                    >
                        {open ? <X size={21} strokeWidth={2} /> : <Menu size={21} strokeWidth={2} />}
                    </button>
                </div>
            </div>

            <CapabilitiesMegaMenu
                id="desktop-capabilities-submenu"
                open={desktopOpenMenu === "Capabilities"}
                onNavigate={() => { pointerOpenedMenu.current = null; setDesktopOpenMenu(null); }}
            />

            {open && (
                <div className="fixed inset-0 z-[60] lg:hidden">
                    <button
                        type="button"
                        aria-label="Close menu"
                        onClick={closeMobileMenu}
                        className="absolute inset-0 bg-slate-950/30"
                    />

                    <div
                        ref={mobilePanelRef}
                        role="dialog"
                        aria-modal="true"
                        aria-label="Mobile navigation"
                        className="absolute inset-x-0 top-0 flex h-[100dvh] flex-col bg-surface shadow-2xl"
                    >
                        <div className="flex h-20 shrink-0 items-center justify-between border-b border-border px-5 sm:px-6">
                            <Link href="/" onClick={closeMenu} className="text-lg font-bold text-text">
                                ADM
                            </Link>

                            <button
                                type="button"
                                aria-label="Close navigation"
                                onClick={closeMobileMenu}
                                className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface text-text-muted transition hover:bg-surface-alt"
                            >
                                <X size={21} />
                            </button>
                        </div>

                        <nav
                            aria-label="Mobile navigation"
                            className="flex-1 overflow-y-auto px-5 py-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-6"
                        >
                            <div className="space-y-1">
                                {navigation.map((item) => {
                                    const isMega = item.mega === true;

                                    if (isMega) {
                                        const isAboutDropdown = !item.href;
                                        const isExpanded = isAboutDropdown
                                            ? aboutOpen
                                            : servicesOpen;
                                        const submenuId = `mobile-${item.title
                                            .toLowerCase()
                                            .replace(/[^a-z0-9]+/g, "-")}-submenu`;
                                        const toggleSubmenu = isAboutDropdown
                                            ? () => setAboutOpen((value) => !value)
                                            : () => setServicesOpen((value) => !value);

                                        return (
                                            <div key={item.title}>
                                                {item.href ? (
                                                    <div className="flex items-center">
                                                        <button type="button" aria-expanded={isExpanded} aria-controls={submenuId} onClick={toggleSubmenu} className="flex min-h-12 flex-1 items-center justify-between rounded-xl px-3 text-left text-base font-semibold text-text transition hover:bg-surface-alt focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">
                                                            {item.title}
                                                            <ChevronDown
                                                                aria-hidden="true"
                                                                size={19}
                                                                className={`transition-transform duration-200 ${
                                                                    isExpanded ? "rotate-180" : ""
                                                                }`}
                                                            />
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        aria-expanded={isExpanded}
                                                        aria-controls={submenuId}
                                                        onClick={toggleSubmenu}
                                                        className="flex min-h-12 w-full items-center justify-between rounded-xl px-3 text-left text-base font-semibold text-text transition hover:bg-surface-alt focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
                                                    >
                                                        {item.title}
                                                        <ChevronDown
                                                            aria-hidden="true"
                                                            size={19}
                                                            className={`transition-transform duration-200 ${
                                                                isExpanded ? "rotate-180" : ""
                                                            }`}
                                                        />
                                                    </button>
                                                )}

                                                <div
                                                    id={submenuId}
                                                    hidden={!isExpanded}
                                                    className="ml-3 mt-1 space-y-1 border-l border-white/10 pl-3"
                                                >
                                                    {item.title === "Capabilities" ? (
                                                        <MobileCapabilitiesContent id={`${submenuId}-content`} onNavigate={closeMenu} />
                                                    ) : item.items.map((child) => {
                                                        const Icon = child.icon;

                                                        return (
                                                            <Link
                                                                key={child.href}
                                                                href={child.href}
                                                                onClick={closeMenu}
                                                                className="flex items-start gap-3 rounded-xl px-3 py-3 transition hover:border hover:border-blue-400/30 hover:bg-blue-500/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
                                                            >
                                                                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-500/15 text-cyan-300">
                                                                    {Icon && (
                                                                        <Icon
                                                                            aria-hidden="true"
                                                                            size={17}
                                                                        />
                                                                    )}
                                                                </span>

                                                                <span className="min-w-0">
                                                                    <span className="block text-sm font-semibold text-white">
                                                                        {child.title}
                                                                    </span>
                                                                    {child.description && (
                                                                        <span className="mt-0.5 block text-xs leading-5 text-slate-300">
                                                                            {child.description}
                                                                        </span>
                                                                    )}
                                                                </span>
                                                            </Link>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        );
                                    }

                                    return (
                                        <Link
                                            key={item.title}
                                            href={item.href}
                                            onClick={closeMenu}
                                            className={
                                                item.primary
                                                    ? "site-button-primary mt-4 flex h-12 w-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
                                                    : "site-nav-link flex min-h-12 items-center rounded-xl px-3 text-base font-semibold text-text transition hover:bg-surface-alt focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
                                            }
                                        >
                                            {item.title}
                                        </Link>
                                    );
                                })}
                            </div>
                        </nav>
                    </div>
                </div>
            )}
        </header>
    );
}
