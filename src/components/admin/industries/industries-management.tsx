"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { Edit3, Plus, Search, Trash2, X } from "lucide-react";
import MediaPicker from "@/components/admin/media/media-picker";
import { PERMISSIONS } from "@/constants/permissions";
import { canAccessAdminPermission } from "@/lib/permissions/admin-access";

type Status = "draft" | "published" | "archived";
type Media = string | { _id?: string; id?: string; url?: string; alt?: string } | null;
type ServiceOption = { _id: string; title: string; slug: string };
type Industry = {
    _id: string;
    title: string;
    slug: string;
    shortDescription: string;
    content: string;
    featuredImage?: Media;
    services: Array<string | { _id?: string; id?: string; title?: string }>;
    technologies: string[];
    status: Status;
    featured: boolean;
    sortOrder: number;
    seo?: { metaTitle?: string; metaDescription?: string; keywords?: string[]; canonicalUrl?: string; robots?: string };
};
type Form = {
    title: string;
    slug: string;
    shortDescription: string;
    content: string;
    featuredImage: string | null;
    services: string[];
    technologies: string;
    status: Status;
    featured: boolean;
    sortOrder: number;
    seo: { metaTitle: string; metaDescription: string; keywords: string; canonicalUrl: string; robots: string };
};
type ApiResult<T> = { success?: boolean; message?: string; data?: T; errors?: unknown };
type AuthUser = { role?: { name?: string | null; permissions?: string[] } };

const emptyForm = (): Form => ({
    title: "", slug: "", shortDescription: "", content: "", featuredImage: null,
    services: [], technologies: "", status: "draft", featured: false, sortOrder: 0,
    seo: { metaTitle: "", metaDescription: "", keywords: "", canonicalUrl: "", robots: "index,follow" },
});

function record(value: unknown): Record<string, unknown> {
    return value && typeof value === "object" ? value as Record<string, unknown> : {};
}

function idOf(value: unknown): string {
    if (typeof value === "string") return value;
    const item = record(value);
    return typeof item._id === "string" ? item._id : typeof item.id === "string" ? item.id : "";
}

function asIndustry(value: unknown): Industry | null {
    const item = record(value);
    const id = idOf(item);
    if (!id || typeof item.title !== "string" || typeof item.slug !== "string") return null;
    const seo = record(item.seo);
    return {
        _id: id,
        title: item.title,
        slug: item.slug,
        shortDescription: typeof item.shortDescription === "string" ? item.shortDescription : "",
        content: typeof item.content === "string" ? item.content : "",
        featuredImage: (item.featuredImage as Media) ?? null,
        services: Array.isArray(item.services) ? item.services as Industry["services"] : [],
        technologies: Array.isArray(item.technologies) ? item.technologies.filter((value): value is string => typeof value === "string") : [],
        status: item.status === "published" || item.status === "archived" ? item.status : "draft",
        featured: item.featured === true,
        sortOrder: Number.isFinite(Number(item.sortOrder)) ? Number(item.sortOrder) : 0,
        seo: {
            metaTitle: typeof seo.metaTitle === "string" ? seo.metaTitle : "",
            metaDescription: typeof seo.metaDescription === "string" ? seo.metaDescription : "",
            keywords: Array.isArray(seo.keywords) ? seo.keywords.filter((word): word is string => typeof word === "string") : [],
            canonicalUrl: typeof seo.canonicalUrl === "string" ? seo.canonicalUrl : "",
            robots: typeof seo.robots === "string" ? seo.robots : "index,follow",
        },
    };
}

function readItems(data: unknown, keys: string[]): unknown[] {
    if (Array.isArray(data)) return data;
    const value = record(data);
    for (const key of keys) if (Array.isArray(value[key])) return value[key] as unknown[];
    return [];
}

function slugify(value: string) {
    return value.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
}

async function errorMessage(response: Response, result: ApiResult<unknown>) {
    if (response.status === 401) return "Your session has expired. Sign in again.";
    if (response.status === 403) return "You do not have permission to perform this action.";
    if (response.status === 400) {
        const fieldErrors = result.errors && typeof result.errors === "object" && "fieldErrors" in result.errors
            ? Object.values((result.errors as { fieldErrors?: Record<string, string[]> }).fieldErrors ?? {}).flat()
            : [];
        return fieldErrors.length ? fieldErrors.join(" ") : result.message ?? "Check the industry fields and try again.";
    }
    return result.message ?? "The request could not be completed. Please try again.";
}

export default function IndustriesManagement() {
    const [items, setItems] = useState<Industry[]>([]);
    const [services, setServices] = useState<ServiceOption[]>([]);
    const [permissions, setPermissions] = useState<string[] | null>(null);
    const [roleName, setRoleName] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState<"all" | Status>("all");
    const [editing, setEditing] = useState<Industry | null>(null);
    const [deleting, setDeleting] = useState<Industry | null>(null);
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState<Form>(emptyForm);

    const canCreate = canAccessAdminPermission(permissions ?? [], PERMISSIONS.INDUSTRY_CREATE, roleName);
    const canUpdate = canAccessAdminPermission(permissions ?? [], PERMISSIONS.INDUSTRY_UPDATE, roleName);
    const canDelete = canAccessAdminPermission(permissions ?? [], PERMISSIONS.INDUSTRY_DELETE, roleName);
    const canReadServices = canAccessAdminPermission(permissions ?? [], PERMISSIONS.SERVICE_READ, roleName);

    useEffect(() => {
        let active = true;
        async function load() {
            const [authResponse, listResponse] = await Promise.all([
                fetch("/api/auth/me", { cache: "no-store" }),
                fetch("/api/industries?limit=100&sort=sortOrder", { cache: "no-store" }),
            ]);
            const auth = await authResponse.json() as ApiResult<AuthUser>;
            const list = await listResponse.json() as ApiResult<{ industries?: unknown[] }>;
            if (!authResponse.ok || !Array.isArray(auth.data?.role?.permissions)) {
                throw new Error(authResponse.status === 401 ? "Your session has expired. Sign in again." : "Unable to verify your permissions.");
            }
            if (!listResponse.ok || !list.success) throw new Error(await errorMessage(listResponse, list));
            const permissionList = auth.data.role.permissions;
            let availableServices: ServiceOption[] = [];
            if (canAccessAdminPermission(permissionList, PERMISSIONS.SERVICE_READ, auth.data.role.name)) {
                const serviceResponse = await fetch("/api/services?limit=100&sort=sortOrder", { cache: "no-store" });
                if (serviceResponse.ok) {
                    const serviceResult = await serviceResponse.json() as ApiResult<{ services?: unknown[] }>;
                    availableServices = readItems(serviceResult.data, ["services"]).flatMap((value) => {
                        const item = record(value);
                        const id = idOf(item);
                        return item.status === "published" && id && typeof item.title === "string" && typeof item.slug === "string"
                            ? [{ _id: id, title: item.title, slug: item.slug }]
                            : [];
                    });
                }
            }
            if (!active) return;
            setPermissions(permissionList);
            setRoleName(auth.data.role.name ?? null);
            setItems(readItems(list.data, ["industries"]).map(asIndustry).filter((item): item is Industry => item !== null));
            setServices(availableServices);
        }
        void load().catch((loadError: unknown) => {
            if (active) setError(loadError instanceof Error ? loadError.message : "Unable to load industries.");
        }).finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, []);

    const filtered = useMemo(() => {
        const needle = search.trim().toLowerCase();
        return items.filter((item) => (statusFilter === "all" || item.status === statusFilter) &&
            (!needle || [item.title, item.slug, item.shortDescription].some((value) => value.toLowerCase().includes(needle))));
    }, [items, search, statusFilter]);

    function openCreate() {
        setEditing(null); setForm(emptyForm()); setError(""); setNotice(""); setShowForm(true);
    }

    function openEdit(item: Industry) {
        setEditing(item);
        setForm({
            title: item.title, slug: item.slug, shortDescription: item.shortDescription, content: item.content,
            featuredImage: idOf(item.featuredImage) || null,
            services: item.services.map(idOf).filter(Boolean), status: item.status, featured: item.featured,
            technologies: item.technologies.join(", "),
            sortOrder: item.sortOrder,
            seo: {
                metaTitle: item.seo?.metaTitle || item.title,
                metaDescription: item.seo?.metaDescription || item.shortDescription,
                keywords: item.seo?.keywords?.join(", ") ?? "",
                canonicalUrl: item.seo?.canonicalUrl ?? "",
                robots: item.seo?.robots ?? "index,follow",
            },
        });
        setError(""); setNotice(""); setShowForm(true);
    }

    async function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (saving || (editing ? !canUpdate : !canCreate)) return;
        setSaving(true); setError(""); setNotice("");
        const payload = {
            title: form.title.trim(),
            ...(!editing ? { slug: slugify(form.slug || form.title) } : {}),
            shortDescription: form.shortDescription.trim(),
            content: form.content.trim(),
            featuredImage: form.featuredImage || null,
            services: form.services,
            technologies: form.technologies.split(",").map((value) => value.trim()).filter(Boolean),
            status: form.status,
            featured: form.featured,
            sortOrder: Number(form.sortOrder),
            seo: {
                metaTitle: form.seo.metaTitle.trim() || form.title.trim(),
                metaDescription: form.seo.metaDescription.trim() || form.shortDescription.trim(),
                keywords: form.seo.keywords.split(",").map((value) => value.trim()).filter(Boolean),
                canonicalUrl: form.seo.canonicalUrl.trim() || undefined,
                robots: form.seo.robots,
            },
        };
        try {
            const response = await fetch(editing ? `/api/industries/${editing._id}` : "/api/industries", {
                method: editing ? "PATCH" : "POST", cache: "no-store",
                headers: { "content-type": "application/json" }, body: JSON.stringify(payload),
            });
            const result = await response.json() as ApiResult<unknown>;
            if (!response.ok || !result.success) { setError(await errorMessage(response, result)); return; }
            const saved = asIndustry(result.data);
            if (!saved) { setError("The server did not confirm the saved industry. Refresh and check the list."); return; }
            setItems((current) => editing ? current.map((item) => item._id === saved._id ? saved : item) : [saved, ...current]);
            setShowForm(false); setEditing(null); setNotice(editing ? "Industry updated." : "Industry created.");
        } catch {
            setError("Unable to save the industry. Check your connection and try again.");
        } finally { setSaving(false); }
    }

    async function remove() {
        if (!deleting || !canDelete) return;
        setSaving(true); setError(""); setNotice("");
        try {
            const response = await fetch(`/api/industries/${deleting._id}`, { method: "DELETE", cache: "no-store" });
            const result = await response.json() as ApiResult<unknown>;
            if (!response.ok || !result.success) { setError(await errorMessage(response, result)); return; }
            setItems((current) => current.filter((item) => item._id !== deleting._id));
            setDeleting(null); setNotice("Industry deleted.");
        } catch { setError("Unable to delete the industry. Check your connection and try again."); }
        finally { setSaving(false); }
    }

    const published = items.filter((item) => item.status === "published").length;
    const drafts = items.filter((item) => item.status === "draft").length;

    return <div className="mx-auto max-w-7xl space-y-6">
        <section className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-sm font-semibold text-blue-600">Content</p><h1 className="mt-1 text-3xl font-black tracking-tight text-slate-900">Industries</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Manage industry pages, related services and search metadata. Drafts stay private until publication checks pass.</p></div>{canCreate && <button onClick={openCreate} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-bold text-white hover:bg-blue-700"><Plus size={18} />Add Industry</button>}</section>
        {error && !showForm && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</p>}
        <section className="grid gap-4 sm:grid-cols-3"><Stat label="Total" value={items.length} /><Stat label="Published" value={published} /><Stat label="Drafts" value={drafts} /></section>
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><div className="grid gap-3 sm:grid-cols-[1fr_auto]"><label className="relative"><span className="sr-only">Search industries</span><Search size={18} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" /><input aria-label="Search industries" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search industries..." className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-11 pr-4 text-sm outline-none focus:border-blue-500 focus:bg-white" /></label><div className="flex gap-2 overflow-x-auto">{(["all", "published", "draft", "archived"] as const).map((filter) => <button key={filter} aria-pressed={statusFilter === filter} onClick={() => setStatusFilter(filter)} className={`whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-bold capitalize ${statusFilter === filter ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>{filter}</button>)}</div></div></section>
        {loading ? <p role="status" className="rounded-2xl bg-white py-16 text-center text-slate-500">Loading industries…</p> : filtered.length ? <section aria-label="Industry records" className="grid gap-4 lg:grid-cols-2">{filtered.map((item) => <article key={item._id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-start justify-between gap-4"><div className="min-w-0"><h2 className="truncate text-lg font-black text-slate-900">{item.title}</h2><p className="mt-1 truncate text-xs text-slate-400">/{item.slug}</p><p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-600">{item.shortDescription}</p></div><div className="flex shrink-0 gap-1">{canUpdate && <button aria-label={`Edit ${item.title}`} onClick={() => openEdit(item)} className="rounded-xl p-2.5 text-slate-500 hover:bg-blue-50 hover:text-blue-600"><Edit3 size={17} /></button>}{canDelete && <button aria-label={`Delete ${item.title}`} onClick={() => setDeleting(item)} className="rounded-xl p-2.5 text-slate-500 hover:bg-red-50 hover:text-red-600"><Trash2 size={17} /></button>}</div></div><div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4"><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold capitalize text-slate-600">{item.status}</span>{item.featured && <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">Featured</span>}<span className="text-xs text-slate-400">Order {item.sortOrder}</span>{item.services.length > 0 && <span className="text-xs text-slate-400">{item.services.length} related service(s)</span>}</div></article>)}</section> : <section className="rounded-2xl border border-slate-200 bg-white py-20 text-center shadow-sm"><h2 className="font-black text-slate-900">{items.length ? "No industries found" : "No industries yet"}</h2><p className="mt-2 text-sm text-slate-500">{items.length ? "Try another search or status filter." : "Create an industry as a draft, then publish it after its content is approved."}</p></section>}

        {showForm && (canCreate || (editing && canUpdate)) && <div className="fixed inset-0 z-[100] grid place-items-center overflow-y-auto bg-slate-950/60 p-3 sm:p-5"><section role="dialog" aria-modal="true" aria-labelledby="industry-dialog-title" className="my-auto max-h-[95dvh] w-full max-w-4xl overflow-y-auto rounded-3xl bg-white shadow-2xl"><header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white p-5 sm:p-6"><div><p className="text-xs font-bold uppercase tracking-widest text-blue-600">Industry content</p><h2 id="industry-dialog-title" className="mt-1 text-xl font-black text-slate-900">{editing ? "Edit Industry" : "Add Industry"}</h2></div><button type="button" aria-label="Close industry form" onClick={() => { setShowForm(false); setError(""); }} className="rounded-xl p-2 text-slate-500 hover:bg-slate-100"><X size={20} /></button></header>
            <form onSubmit={save} className="space-y-5 p-5 sm:p-6">
                {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
                <div className="grid gap-4 sm:grid-cols-2"><Field label="Industry title" htmlFor="industry-title"><input id="industry-title" required minLength={3} maxLength={150} value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value, ...(!editing && !current.slug ? { slug: slugify(event.target.value) } : {}) }))} className="input" /></Field><Field label="URL slug" htmlFor="industry-slug"><input id="industry-slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={200} readOnly={Boolean(editing)} value={form.slug} onChange={(event) => setForm((current) => ({ ...current, slug: event.target.value }))} className="input read-only:bg-slate-100" /><span className="mt-1 block text-xs text-slate-500">{editing ? "Existing public URLs are preserved." : "Lowercase letters, numbers and hyphens."}</span></Field></div>
                <Field label="Short description" htmlFor="industry-short-description"><textarea id="industry-short-description" required minLength={10} maxLength={300} rows={3} value={form.shortDescription} onChange={(event) => setForm((current) => ({ ...current, shortDescription: event.target.value }))} className="input min-h-24 resize-y py-3" /></Field>
                <Field label="Page content" htmlFor="industry-content"><textarea id="industry-content" required minLength={20} rows={9} value={form.content} onChange={(event) => setForm((current) => ({ ...current, content: event.target.value }))} className="input min-h-52 resize-y py-3 font-mono text-xs" /><span className="mt-1 block text-xs text-slate-500">HTML is sanitized before public rendering. Draft content is not public.</span></Field>
                <MediaPicker value={form.featuredImage} onChange={(featuredImage) => setForm((current) => ({ ...current, featuredImage }))} label="Featured image" description="Choose approved media from the shared library." accept="image" />
                <div className="-mt-2 rounded-xl bg-slate-50 px-4 py-3"><h3 className="text-sm font-bold text-slate-700">Featured image alt text</h3><p className="mt-1 text-sm text-slate-600">The selected media item&apos;s alternative text is used on public cards and detail pages. Update it in Media Library if it needs correction.</p></div>
                <Field label="Technologies and capabilities (comma-separated)" htmlFor="industry-technologies"><input id="industry-technologies" value={form.technologies} onChange={(event) => setForm((current) => ({ ...current, technologies: event.target.value }))} placeholder="AI, Cloud, Analytics" className="input" /></Field>
                {canReadServices && <fieldset className="rounded-2xl border border-slate-200 p-4"><legend className="px-2 text-sm font-bold text-slate-800">Related published services</legend>{services.length ? <div className="grid gap-2 sm:grid-cols-2">{services.map((service) => <label key={service._id} className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 hover:bg-slate-50"><input type="checkbox" checked={form.services.includes(service._id)} onChange={(event) => setForm((current) => ({ ...current, services: event.target.checked ? [...new Set([...current.services, service._id])] : current.services.filter((id) => id !== service._id) }))} /><span className="text-sm text-slate-700">{service.title}</span></label>)}</div> : <p className="text-sm text-slate-500">No related services are available.</p>}</fieldset>}
                <section className="rounded-2xl border border-slate-200 p-4"><h3 className="font-bold text-slate-900">Search metadata</h3><div className="mt-4 grid gap-4 sm:grid-cols-2"><Field label="Meta title" htmlFor="industry-meta-title"><input id="industry-meta-title" maxLength={70} value={form.seo.metaTitle} onChange={(event) => setForm((current) => ({ ...current, seo: { ...current.seo, metaTitle: event.target.value } }))} className="input" /></Field><Field label="Meta description" htmlFor="industry-meta-description"><textarea id="industry-meta-description" maxLength={170} rows={3} value={form.seo.metaDescription} onChange={(event) => setForm((current) => ({ ...current, seo: { ...current.seo, metaDescription: event.target.value } }))} className="input min-h-20 py-3" /></Field><Field label="Keywords (comma-separated)" htmlFor="industry-keywords"><input id="industry-keywords" value={form.seo.keywords} onChange={(event) => setForm((current) => ({ ...current, seo: { ...current.seo, keywords: event.target.value } }))} className="input" /></Field><Field label="Canonical URL (optional)" htmlFor="industry-canonical"><input id="industry-canonical" type="url" value={form.seo.canonicalUrl} onChange={(event) => setForm((current) => ({ ...current, seo: { ...current.seo, canonicalUrl: event.target.value } }))} className="input" placeholder="https://..." /></Field><Field label="Robots" htmlFor="industry-robots"><select id="industry-robots" value={form.seo.robots} onChange={(event) => setForm((current) => ({ ...current, seo: { ...current.seo, robots: event.target.value } }))} className="input"><option value="index,follow">Index, follow</option><option value="noindex,follow">Noindex, follow</option></select></Field><Field label="Display order" htmlFor="industry-sort-order"><input id="industry-sort-order" type="number" min={0} step={1} value={form.sortOrder} onChange={(event) => setForm((current) => ({ ...current, sortOrder: Number(event.target.value) }))} className="input" /></Field></div></section>
                <div className="grid gap-4 sm:grid-cols-2"><Field label="Publication status" htmlFor="industry-status"><select id="industry-status" value={form.status} onChange={(event) => setForm((current) => ({ ...current, status: event.target.value as Status }))} className="input"><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select></Field><label className="flex min-h-11 items-center gap-3 rounded-xl border border-slate-200 px-4"><input type="checkbox" checked={form.featured} onChange={(event) => setForm((current) => ({ ...current, featured: event.target.checked }))} /><span className="text-sm font-bold text-slate-800">Featured industry</span></label></div>
                <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end"><button type="button" onClick={() => { setShowForm(false); setError(""); }} className="min-h-11 rounded-xl border border-slate-200 px-5 text-sm font-bold text-slate-700">Cancel</button><button disabled={saving} type="submit" className="min-h-11 rounded-xl bg-blue-600 px-6 text-sm font-bold text-white disabled:opacity-50">{saving ? "Saving…" : editing ? "Save changes" : "Create industry"}</button></div>
            </form></section></div>}
        {deleting && <div className="fixed inset-0 z-[110] grid place-items-center bg-slate-950/60 p-4"><section role="dialog" aria-modal="true" aria-labelledby="delete-industry-title" className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"><h2 id="delete-industry-title" className="text-xl font-black text-slate-900">Delete industry?</h2><p className="mt-2 text-sm text-slate-600">This removes the industry from public discovery and marks it deleted in the CMS.</p>{error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}<div className="mt-6 flex justify-end gap-3"><button onClick={() => { setDeleting(null); setError(""); }} className="min-h-11 rounded-xl border px-5 text-sm font-bold">Cancel</button><button disabled={saving} onClick={() => void remove()} className="min-h-11 rounded-xl bg-red-600 px-5 text-sm font-bold text-white disabled:opacity-50">{saving ? "Deleting…" : "Delete"}</button></div></section></div>}
    </div>;
}

function Stat({ label, value }: { label: string; value: number }) {
    return <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-sm font-medium text-slate-500">{label}</p><p className="mt-2 text-3xl font-black text-slate-900">{value}</p></div>;
}

function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: React.ReactNode }) {
    return <div><label htmlFor={htmlFor} className="mb-2 block text-sm font-bold text-slate-700">{label}</label>{children}</div>;
}
