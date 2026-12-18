"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
    ContactFormSchema,
    ContactFormSchemaType,
} from "@/validators/contact-form.validator";
import { motion } from "framer-motion";

import { Send } from "lucide-react";

import { useCreateLead } from "@/hooks/useCreateLead";
import { trackPageView } from "@/lib/analytics";

export default function ContactFormSection() {
    const [serviceChoices, setServiceChoices] = useState<Array<{ name: string }>>([]);
    const [submissionKey, setSubmissionKey] = useState<string | null>(null);
    const [submissionAttempted, setSubmissionAttempted] = useState(false);
    const formStartTracked = useRef(false);

    useEffect(() => {
        trackPageView("contact_page_view");
        let cancelled = false;
        fetch("/api/public/services", { cache: "no-store" })
            .then(async (response) => response.ok ? response.json() : null)
            .then((result) => {
                if (!cancelled && Array.isArray(result?.data)) {
                    const choices = result.data
                        .filter((service: unknown): service is { title: string } => Boolean(service && typeof service === "object" && typeof (service as { title?: unknown }).title === "string"))
                        .map((service: { title: string }) => ({ name: service.title }));
                    setServiceChoices(choices);
                }
            })
            .catch(() => undefined);
        return () => { cancelled = true; };
    }, []);

    const {
        register,
        handleSubmit,
        formState: { errors },
        reset,
    } = useForm<ContactFormSchemaType>({
        resolver: zodResolver(
            ContactFormSchema
        ),

        defaultValues: {
            fullName: "",
            email: "",
            phone: "",
            company: "",
            website: "",
            websiteUrl: "",
            serviceInterestLabels: [],
            budget: "",
            message: "",
        },
    });

    const createLeadMutation =
        useCreateLead();
    const [submitFeedback, setSubmitFeedback] = useState("");

    const onSubmit = async (
        data: ContactFormSchemaType
    ) => {
        if (createLeadMutation.isPending) return;
        setSubmitFeedback("");
        const requestKey = submissionKey ?? crypto.randomUUID();
        setSubmissionKey(requestKey);
        setSubmissionAttempted(true);

        createLeadMutation.mutate(
            {
                submissionKey: requestKey,
                fullName: data.fullName,
                email: data.email,
                phone: data.phone || undefined,
                company: data.company || undefined,
                website: data.website || undefined,
                websiteUrl: data.websiteUrl || "",
                serviceInterestLabels: data.serviceInterestLabels,
                budget: data.budget || undefined,
                message: data.message,
            },
            {
                onSuccess: () => {
                    trackPageView("contact_form_success");
                    setSubmitFeedback("Thanks. Your inquiry has been received.");
                    reset();
                    setSubmissionKey(null);
                    setSubmissionAttempted(false);
                },
                onError: () => {
                    setSubmissionAttempted(true);
                    trackPageView("contact_form_error");
                },
            }
        );
    };

    return (
        <section
            id="contact-form"
            className="bg-slate-950 py-16 lg:py-20"
        >
            <div className="container mx-auto px-4 lg:px-8">

                <div className="grid gap-8 lg:grid-cols-[1fr_1.35fr] lg:gap-12">
                    {/* Left Side */}

                    <motion.div
                        initial={{ opacity: 0, x: -40 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        className="flex flex-col justify-center"
                    >
                        <span className="inline-flex w-fit rounded-full border border-slate-700 bg-slate-900/90 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-blue-200 sm:text-xs">
                            Send Project Inquiry
                        </span>

                        <h2 className="mt-4 text-3xl font-black leading-tight text-white sm:text-4xl lg:text-5xl">
                            Let&apos;s Build
                            <span className="mt-1 block bg-gradient-to-r from-blue-300 via-cyan-300 to-white bg-clip-text text-transparent">
                                Something Great
                            </span>
                        </h2>

                        <p className="mt-5 text-sm leading-6 text-slate-300 sm:text-base sm:leading-7">
                            Share a short description of what you need. A service selection is optional.
                        </p>

                        <div className="mt-8 space-y-3">
                            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
                                <h4 className="text-sm font-bold text-white">
                                    ✔ Consultation request
                                </h4>

                                <p className="mt-1 text-sm text-slate-400">
                                    Share context if you would like to request an initial discussion.
                                </p>
                            </div>

                            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
                                <h4 className="text-sm font-bold text-white">
                                    ✔ Project context
                                </h4>

                                <p className="mt-1 text-sm text-slate-400">
                                    Add the goals, constraints and questions that matter to you.
                                </p>
                            </div>

                            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
                                <h4 className="text-sm font-bold text-white">
                                    ✔ Follow-up
                                </h4>

                                <p className="mt-1 text-sm text-slate-400">
                                    The team can respond using the contact details you provide.
                                </p>
                            </div>
                        </div>
                    </motion.div>

                    {/* Right Side */}

                    <motion.form
                        initial={{ opacity: 0, x: 40 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        onSubmit={handleSubmit(onSubmit)}
                        onChangeCapture={() => {
                            if (createLeadMutation.isPending) return;
                            if (submissionAttempted || !submissionKey) {
                                setSubmissionKey(crypto.randomUUID());
                                setSubmissionAttempted(false);
                            }
                        }}
                        onFocusCapture={() => {
                            if (!submissionKey) setSubmissionKey(crypto.randomUUID());
                            if (!formStartTracked.current) {
                                formStartTracked.current = true;
                                trackPageView("contact_form_start");
                            }
                        }}
                        className="rounded-[24px] border border-slate-800 bg-slate-900/80 p-5 shadow-xl shadow-slate-950/30 sm:p-6 lg:p-8"
                        aria-busy={createLeadMutation.isPending}
                    >
                        <input {...register("websiteUrl")} type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="sr-only" />
                        {/* Row 1 */}

                        <div className="grid gap-4 md:grid-cols-2">
                            <div>
                                <label htmlFor="contact-full-name" className="mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-slate-300">
                                    Full Name <span className="normal-case text-slate-400">(required)</span>
                                </label>

                                <input
                                    id="contact-full-name"
                                    disabled={createLeadMutation.isPending}
                                    autoComplete="name"
                                    aria-required="true"
                                    aria-invalid={Boolean(errors.fullName)}
                                    aria-describedby={errors.fullName ? "contact-full-name-error" : undefined}
                                    {...register("fullName")}
                                    placeholder="John Doe"
                                    className="h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white placeholder:text-slate-500 outline-none transition focus:border-blue-500"
                                />
                                {errors.fullName && (
                                    <p className="mt-2 text-xs text-red-400">
                                        <span id="contact-full-name-error" role="alert">{errors.fullName.message}</span>
                                    </p>
                                )}
                            </div>

                            <div>
                                <label htmlFor="contact-email" className="mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-slate-300">
                                    Business email <span className="normal-case text-slate-400">(required)</span>
                                </label>

                                <input
                                    id="contact-email"
                                    disabled={createLeadMutation.isPending}
                                    aria-invalid={Boolean(errors.email)}
                                    aria-describedby={errors.email ? "contact-email-error" : undefined}
                                    type="email"
                                    autoComplete="email"
                                    aria-required="true"
                                    {...register("email")}
                                    placeholder="john@example.com"
                                    className="h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white placeholder:text-slate-500 outline-none transition focus:border-blue-500"
                                />
                                {errors.email && <p id="contact-email-error" className="mt-2 text-xs text-red-400" role="alert">{errors.email.message}</p>}
                            </div>
                        </div>

                        {/* Row 2 */}

                        <div className="mt-4 grid gap-4 md:grid-cols-2">
                            <div>
                                <label htmlFor="contact-phone" className="mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-slate-300">
                                    Phone <span className="normal-case text-slate-400">(optional)</span>
                                </label>

                                <input
                                    id="contact-phone"
                                    disabled={createLeadMutation.isPending}
                                    type="tel"
                                    autoComplete="tel"
                                    inputMode="tel"
                                    {...register("phone")}
                                    placeholder="+92..."
                                    className="h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white placeholder:text-slate-500 outline-none transition focus:border-blue-500"
                                />
                            </div>

                            <div>
                                <label htmlFor="contact-company" className="mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-slate-300">
                                    Company <span className="normal-case text-slate-400">(optional)</span>
                                </label>

                                <input
                                    id="contact-company"
                                    disabled={createLeadMutation.isPending}
                                    autoComplete="organization"
                                    {...register("company")}
                                    placeholder="Company Name"
                                    className="h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white placeholder:text-slate-500 outline-none transition focus:border-blue-500"
                                />
                            </div>
                        </div>

                        {/* Website */}

                        <div className="mt-4">
                            <label htmlFor="contact-website" className="mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-slate-300">
                                Website <span className="normal-case text-slate-400">(optional)</span>
                            </label>

                            <input
                                id="contact-website"
                                disabled={createLeadMutation.isPending}
                                {...register("website")}
                                    autoComplete="url"
                                    inputMode="url"
                                placeholder="https://"
                                className="h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white placeholder:text-slate-500 outline-none transition focus:border-blue-500"
                            />
                        </div>

                        {/* Services */}

                        <fieldset className="mt-5">
                            <legend className="mb-3 block text-xs font-semibold uppercase tracking-[0.12em] text-slate-300">
                                Interested Services <span className="normal-case text-slate-400">(optional)</span>
                            </legend>

                            <div className="grid gap-2 sm:grid-cols-2">
                                {serviceChoices.map((service) => (
                                    <label
                                        key={service.name}
                                        className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-700 bg-slate-950 p-3 transition hover:border-blue-500"
                                    >
                                        <input
                                            type="checkbox"
                                            disabled={createLeadMutation.isPending}
                                            value={service.name}
                                            {...register("serviceInterestLabels")}
                                            className="h-4 w-4 rounded border-slate-600 bg-slate-900 text-blue-500"
                                        />

                                        <span className="text-sm font-medium text-slate-200">
                                            {service.name}
                                        </span>
                                    </label>
                                ))}
                            </div>
                            {!serviceChoices.length && <p className="mt-2 text-sm text-slate-400">Published service choices are temporarily unavailable. You can still describe your needs in the message.</p>}
                        </fieldset>

                        {/* Budget */}

                        <div className="mt-5">
                            <label htmlFor="contact-budget" className="mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-slate-300">
                                Estimated Budget <span className="normal-case text-slate-400">(optional)</span>
                            </label>

                            <select
                                id="contact-budget"
                                disabled={createLeadMutation.isPending}
                                {...register("budget")}
                                className="h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white outline-none transition focus:border-blue-500"
                            >
                                <option value="">Select Budget</option>
                                <option value="<5000">Less than $5K</option>
                                <option value="5000-10000">$5K – $10K</option>
                                <option value="10000-25000">$10K – $25K</option>
                                <option value="25000+">$25K+</option>
                                <option value="custom">Custom</option>
                            </select>
                        </div>

                        {/* Message */}

                        <div className="mt-5">
                            <label htmlFor="contact-message" className="mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-slate-300">
                                Project Details <span className="normal-case text-slate-400">(required)</span>
                            </label>

                            <textarea
                                id="contact-message"
                                disabled={createLeadMutation.isPending}
                                aria-required="true"
                                aria-invalid={Boolean(errors.message)}
                                aria-describedby={errors.message ? "contact-message-error" : undefined}
                                rows={5}
                                {...register("message")}
                                placeholder="Tell us about your project..."
                                className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-white placeholder:text-slate-500 outline-none transition focus:border-blue-500"
                            />
                            {errors.message && <p id="contact-message-error" className="mt-2 text-xs text-red-400" role="alert">{errors.message.message}</p>}
                        </div>

                        {/* Button */}

                        <button
                            type="submit"
                            disabled={createLeadMutation.isPending}
                            className="mt-6 flex h-11 w-full items-center justify-center rounded-xl bg-blue-600 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-70"
                        >
                            {createLeadMutation.isPending
                                ? "Sending..."
                                : "Send Inquiry"}

                            {!createLeadMutation.isPending && (
                                <Send
                                    size={16}
                                    className="ml-2"
                                />
                            )}
                        </button>
                        {submitFeedback && (
                            <p className="mt-3 text-sm text-emerald-300" role="status" aria-live="polite">
                                {submitFeedback}
                            </p>
                        )}
                        <p className="mt-3 text-xs leading-5 text-slate-400">
                            We use these details to review and respond to your inquiry. See our{" "}
                            <Link href="/privacy-policy" className="font-semibold text-blue-300 underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300">Privacy Policy</Link>.
                        </p>
                        {createLeadMutation.isError && (
                            <p className="mt-3 text-sm text-red-300" role="alert" aria-live="assertive">
                                We couldn&apos;t send your inquiry. Your details are still here; please try again.
                            </p>
                        )}
                    </motion.form>
                </div>

            </div>
        </section>
    );
}
