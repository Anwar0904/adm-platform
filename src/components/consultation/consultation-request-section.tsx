"use client";

import {
    useEffect,
    useRef,
    useState,
} from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";

import {
    Controller,
    useForm,
    useWatch,
} from "react-hook-form";

import {
    AnimatePresence,
    motion,
} from "framer-motion";

import {
    ArrowLeft,
    ArrowRight,
    Building2,
    CalendarClock,
    Check,
    CheckCircle2,
    FileText,
    LoaderCircle,
    Mail,
    MessageSquareText,
    Phone,
    UserRound,
    Video,
} from "lucide-react";

import {
    trackPageView,
} from "@/lib/analytics";
import {
    ConsultationFormSchema,
    ConsultationFormInput,
    ConsultationFormValues,
} from "@/validators/consultation-form.validator";

const projectTypes = [
    "Website Development",
    "Web Application",
    "Mobile Application",
    "AI Solution",
    "Cloud & DevOps",
    "Blockchain Solution",
    "UI/UX Design",
    "Digital Transformation",
    "Other",
];

const budgets = [
    "Under $5,000",
    "$5,000 – $10,000",
    "$10,000 – $25,000",
    "$25,000 – $50,000",
    "$50,000+",
    "Not decided yet",
];

const timelines = [
    "As soon as possible",
    "Within 1 month",
    "1 – 3 months",
    "3 – 6 months",
    "More than 6 months",
    "Flexible",
];

const steps = [
    {
        number: 1,
        title: "Contact details",
    },
    {
        number: 2,
        title: "Project details",
    },
    {
        number: 3,
        title: "Review & submit",
    },
];

export default function ConsultationRequestSection() {
    useEffect(() => {
        trackPageView("consultation_page_view");
    }, []);

    const [currentStep, setCurrentStep] =
        useState(1);

    const [submitError, setSubmitError] =
        useState("");

    const [submitted, setSubmitted] =
        useState(false);
    const [availableServices, setAvailableServices] = useState<Array<{ slug: string; title: string }>>([]);
    const [submissionKey, setSubmissionKey] = useState<string | null>(null);
    const [submissionAttempted, setSubmissionAttempted] = useState(false);
    const formStartTracked = useRef(false);

    const {
        register,
        setValue,
        control,
        handleSubmit,
        trigger,
        reset,
        formState: {
            errors,
            isSubmitting,
        },
    } = useForm<ConsultationFormInput, unknown, ConsultationFormValues>({
        resolver: zodResolver(
            ConsultationFormSchema
        ),

        defaultValues: {
            fullName: "",
            email: "",
            phone: "",
            company: "",
            projectType: "",
            serviceSlug: "",
            budget: "",
            timeline: "",
            preferredContact: "email",
            projectTitle: "",
            message: "",
        },
    });

    useEffect(() => {
        let cancelled = false;
        fetch("/api/public/services", { cache: "no-store" })
            .then(async (response) => response.ok ? response.json() : null)
            .then((result) => {
                const entries = Array.isArray(result?.data) ? result.data : [];
                const valid = entries.filter((entry: unknown): entry is { slug: string; title: string } => Boolean(entry && typeof entry === "object" && typeof (entry as { slug?: unknown }).slug === "string" && typeof (entry as { title?: unknown }).title === "string"));
                if (!cancelled) {
                    setAvailableServices(valid);
                    const requestedSlug = new URLSearchParams(window.location.search).get("service");
                    if (requestedSlug && valid.some((service: { slug: string }) => service.slug === requestedSlug)) setValue("serviceSlug", requestedSlug, { shouldValidate: false });
                }
            })
            .catch(() => { if (!cancelled) setAvailableServices([]); });
        return () => { cancelled = true; };
    }, [setValue]);

    const formValues = useWatch({ control });

    const nextStep = async () => {
        const fieldsToValidate: Array<
            keyof ConsultationFormValues
        > =
            currentStep === 1
                ? [
                    "fullName",
                    "email",
                ]
                : ["message"];

        const isValid =
            await trigger(
                fieldsToValidate
            );

        if (!isValid) {
            return;
        }

        setCurrentStep(
            (step) =>
                Math.min(step + 1, 3)
        );
    };

    const previousStep = () => {
        setCurrentStep(
            (step) =>
                Math.max(step - 1, 1)
        );
    };

    const onSubmit = async (
        values: ConsultationFormValues
    ) => {
        const requestKey = submissionKey ?? crypto.randomUUID();
        setSubmissionKey(requestKey);
        setSubmissionAttempted(true);
        const fallbackMessage = "We couldn't submit your consultation request. Your details are still here; please try again.";

        try {
            setSubmitError("");

            const response = await fetch("/api/public/consultation", {
                method: "POST",
                headers: { "content-type": "application/json", "Idempotency-Key": requestKey },
                body: JSON.stringify(values),
            });

            const contentType =
                response.headers.get("content-type");

            let result = null;

            if (
                contentType?.includes("application/json")
            ) {
                result = await response.json();
            }

            if (!response.ok) {
                const serverMessage =
                    result && typeof result === "object" && "message" in result && typeof result.message === "string"
                        ? result.message
                        : fallbackMessage;
                setSubmitError(serverMessage);
                setSubmissionAttempted(true);
                trackPageView("consultation_form_error");
                return;
            }

            trackPageView("consultation_form_success");

            setSubmitted(true);
            setCurrentStep(1);
            reset();
            setSubmissionKey(null);
            setSubmissionAttempted(false);
        } catch {
            setSubmissionAttempted(true);
            trackPageView("consultation_form_error");
            setSubmitError(fallbackMessage);
        }
    };

    if (submitted) {
        return (
            <section
                id="consultation-form"
                className="bg-slate-50 py-24 lg:py-32"
            >
                <div className="container mx-auto px-4 lg:px-8">
                    <motion.div
                        initial={{
                            opacity: 0,
                            scale: 0.96,
                        }}
                        animate={{
                            opacity: 1,
                            scale: 1,
                        }}
                        className="mx-auto max-w-3xl rounded-[36px] border border-emerald-200 bg-white px-6 py-16 text-center shadow-xl sm:px-12"
                    >
                        <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-emerald-100">
                            <CheckCircle2
                                size={48}
                                className="text-emerald-600"
                            />
                        </div>

                        <h2 className="mt-8 text-3xl font-black text-slate-900 sm:text-5xl">
                            Request Submitted
                        </h2>

                        <p className="mx-auto mt-6 max-w-xl text-lg leading-8 text-slate-600">
                            Your consultation request
                            has been received. The team
                            can review the details and
                            follow up using the contact
                            information you provided.
                        </p>

                        <button
                            type="button"
                            onClick={() =>
                                setSubmitted(false)
                            }
                            className="mt-10 rounded-2xl bg-blue-600 px-8 py-4 font-semibold text-white transition hover:bg-blue-700"
                        >
                            Submit Another Request
                        </button>
                    </motion.div>
                </div>
            </section>
        );
    }

    return (
        <section
            id="consultation-form"
            className="relative overflow-hidden bg-slate-50 py-24 lg:py-32"
        >
            <div className="absolute left-0 top-0 h-96 w-96 rounded-full bg-blue-500/5 blur-[140px]" />

            <div className="absolute bottom-0 right-0 h-96 w-96 rounded-full bg-cyan-500/5 blur-[140px]" />

            <div className="container relative mx-auto px-4 lg:px-8">
                <div className="mx-auto mb-14 max-w-3xl text-center">
                    <span className="inline-flex rounded-full bg-blue-100 px-5 py-2 text-sm font-semibold text-blue-700">
                        Start Your Consultation
                    </span>

                    <h2 className="mt-6 text-4xl font-black text-slate-900 sm:text-5xl lg:text-6xl">
                        Tell Us About Your
                        <span className="block bg-gradient-to-r from-blue-600 to-cyan-500 bg-clip-text text-transparent">
                            Project Idea
                        </span>
                    </h2>

                    <p className="mt-6 text-lg leading-8 text-slate-600">
                        Share your project details so the team can review your request and follow up.
                    </p>
                </div>

                <div className="mx-auto max-w-6xl">
                    {/* Step indicator */}

                    <div className="mb-10 grid gap-4 sm:grid-cols-3">
                        {steps.map((step) => {
                            const completed =
                                currentStep >
                                step.number;

                            const active =
                                currentStep ===
                                step.number;

                            return (
                                <div
                                    key={step.number}
                                    className={`flex items-center gap-4 rounded-2xl border p-4 transition ${active
                                        ? "border-blue-500 bg-blue-50"
                                        : completed
                                            ? "border-emerald-200 bg-emerald-50"
                                            : "border-slate-200 bg-white"
                                        }`}
                                >
                                    <div
                                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-bold ${active
                                            ? "bg-blue-600 text-white"
                                            : completed
                                                ? "bg-emerald-500 text-white"
                                                : "bg-slate-100 text-slate-500"
                                            }`}
                                    >
                                        {completed ? (
                                            <Check size={20} />
                                        ) : (
                                            step.number
                                        )}
                                    </div>

                                    <div>
                                        <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
                                            Step {step.number}
                                        </p>

                                        <p className="mt-1 font-bold text-slate-900">
                                            {step.title}
                                        </p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <form
                        onSubmit={handleSubmit(
                            onSubmit
                        )}
                        onFocusCapture={() => {
                            if (!submissionKey) setSubmissionKey(crypto.randomUUID());
                            if (!formStartTracked.current) {
                                formStartTracked.current = true;
                                trackPageView("consultation_form_start");
                            }
                        }}
                        onChangeCapture={() => {
                            if (isSubmitting) return;
                            if (submissionAttempted || !submissionKey) {
                                setSubmissionKey(crypto.randomUUID());
                                setSubmissionAttempted(false);
                            }
                        }}
                        className="overflow-hidden rounded-[36px] border border-slate-200 bg-white shadow-[0_30px_80px_rgba(15,23,42,.08)]"
                    >
                        <input {...register("websiteUrl")} type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="sr-only" />
                        <div className="grid lg:grid-cols-[1fr_340px]">
                            {/* Form */}

                            <div className="min-w-0 p-6 sm:p-10 lg:p-12">
                                <AnimatePresence
                                    mode="wait"
                                >
                                    {currentStep === 1 && (
                                        <motion.div
                                            key="contact-step"
                                            initial={{
                                                opacity: 0,
                                                x: 20,
                                            }}
                                            animate={{
                                                opacity: 1,
                                                x: 0,
                                            }}
                                            exit={{
                                                opacity: 0,
                                                x: -20,
                                            }}
                                        >
                                            <div className="mb-8">
                                                <h3 className="text-3xl font-black text-slate-900">
                                                    Contact Information
                                                </h3>

                                                <p className="mt-3 text-slate-600">
                                                    Tell us who you
                                                    are and how you
                                                    prefer to be
                                                    contacted.
                                                </p>
                                            </div>

                                            <div className="grid gap-6 sm:grid-cols-2">
                                                <FormField
                                                    id="consult-full-name"
                                                    label="Full name (required)"
                                                    error={
                                                        errors
                                                            .fullName
                                                            ?.message
                                                    }
                                                    icon={
                                                        <UserRound
                                                            size={18}
                                                        />
                                                    }
                                                >
                                                    <input
                                                        id="consult-full-name"
                                                        autoComplete="name"
                                                        aria-required="true"
                                                        aria-invalid={Boolean(errors.fullName)}
                                                        aria-describedby={errors.fullName ? "consult-full-name-error" : undefined}
                                                        {...register(
                                                            "fullName"
                                                        )}
                                                        placeholder="Your full name"
                                                        className="form-input"
                                                    />
                                                </FormField>

                                                <FormField id="consult-service" label="Specific ADM service (optional)">
                                                    <select id="consult-service" {...register("serviceSlug")} className="form-input" aria-describedby="consult-service-help">
                                                        <option value="">Choose a published service</option>
                                                        {availableServices.map((service) => <option key={service.slug} value={service.slug}>{service.title}</option>)}
                                                    </select>
                                                    <p id="consult-service-help" className="mt-2 text-sm text-slate-500">The selection is checked against currently published services when you submit.</p>
                                                </FormField>

                                                <FormField
                                                    id="consult-email"
                                                    label="Business email (required)"
                                                    error={
                                                        errors.email
                                                            ?.message
                                                    }
                                                    icon={
                                                        <Mail
                                                            size={18}
                                                        />
                                                    }
                                                >
                                                    <input
                                                        id="consult-email"
                                                        type="email"
                                                        autoComplete="email"
                                                        aria-required="true"
                                                        aria-invalid={Boolean(errors.email)}
                                                        aria-describedby={errors.email ? "consult-email-error" : undefined}
                                                        {...register(
                                                            "email"
                                                        )}
                                                        placeholder="you@company.com"
                                                        className="form-input"
                                                    />
                                                </FormField>

                                                <FormField
                                                    id="consult-phone"
                                                    label="Phone number (optional)"
                                                    error={
                                                        errors.phone
                                                            ?.message
                                                    }
                                                    icon={
                                                        <Phone
                                                            size={18}
                                                        />
                                                    }
                                                >
                                                    <input
                                                        id="consult-phone"
                                                        type="tel"
                                                        autoComplete="tel"
                                                        inputMode="tel"
                                                        {...register(
                                                            "phone"
                                                        )}
                                                        placeholder="+92..."
                                                        className="form-input"
                                                    />
                                                </FormField>

                                                <FormField
                                                    id="consult-company"
                                                    label="Company (optional)"
                                                    error={
                                                        errors.company
                                                            ?.message
                                                    }
                                                    icon={
                                                        <Building2
                                                            size={18}
                                                        />
                                                    }
                                                >
                                                    <input
                                                        id="consult-company"
                                                        {...register(
                                                            "company"
                                                        )}
                                                        placeholder="Company name"
                                                        className="form-input"
                                                    />
                                                </FormField>
                                            </div>

                                            <fieldset className="mt-8">
                                                <legend className="font-bold text-slate-900">
                                                    Preferred contact
                                                    method
                                                </legend>

                                                <Controller
                                                    name="preferredContact"
                                                    control={control}
                                                    render={({
                                                        field,
                                                    }) => (
                                                        <div className="mt-4 grid gap-4 sm:grid-cols-3" role="group" aria-label="Preferred contact method">
                                                            {[
                                                                {
                                                                    value:
                                                                        "email",
                                                                    label:
                                                                        "Email",
                                                                    icon: Mail,
                                                                },
                                                                {
                                                                    value:
                                                                        "phone",
                                                                    label:
                                                                        "Phone",
                                                                    icon: Phone,
                                                                },
                                                                {
                                                                    value:
                                                                        "video-call",
                                                                    label:
                                                                        "Video call",
                                                                    icon: Video,
                                                                },
                                                            ].map(
                                                                (option) => {
                                                                    const Icon =
                                                                        option.icon;

                                                                    const selected =
                                                                        field.value ===
                                                                        option.value;

                                                                    return (
                                                                        <button
                                                                            key={
                                                                                option.value
                                                                            }
                                                                            type="button"
                                                                            aria-pressed={selected}
                                                                            onClick={() =>
                                                                                field.onChange(
                                                                                    option.value
                                                                                )
                                                                            }
                                                                            className={`flex items-center justify-center gap-3 rounded-2xl border px-4 py-4 font-semibold transition ${selected
                                                                                ? "border-blue-500 bg-blue-50 text-blue-700"
                                                                                : "border-slate-200 text-slate-600 hover:border-blue-300"
                                                                                }`}
                                                                        >
                                                                            <Icon
                                                                                size={
                                                                                    18
                                                                                }
                                                                            />

                                                                            {
                                                                                option.label
                                                                            }
                                                                        </button>
                                                                    );
                                                                }
                                                            )}
                                                        </div>
                                                    )}
                                                />
                                            </fieldset>
                                        </motion.div>
                                    )}

                                    {currentStep === 2 && (
                                        <motion.div
                                            key="project-step"
                                            initial={{
                                                opacity: 0,
                                                x: 20,
                                            }}
                                            animate={{
                                                opacity: 1,
                                                x: 0,
                                            }}
                                            exit={{
                                                opacity: 0,
                                                x: -20,
                                            }}
                                        >
                                            <div className="mb-8">
                                                <h3 className="text-3xl font-black text-slate-900">
                                                    Project Details
                                                </h3>

                                                <p className="mt-3 text-slate-600">
                                                    Provide enough
                                                    context for our
                                                    team to understand
                                                    your goals.
                                                </p>
                                            </div>

                                            <div className="grid gap-6 sm:grid-cols-2">
                                                <FormField
                                                    id="consult-project-type"
                                                    label="Project type (optional)"
                                                    error={
                                                        errors
                                                            .projectType
                                                            ?.message
                                                    }
                                                >
                                                    <select
                                                        id="consult-project-type"
                                                        {...register(
                                                            "projectType"
                                                        )}
                                                        className="form-input"
                                                    >
                                                        <option value="">
                                                            Select project
                                                            type
                                                        </option>

                                                        {projectTypes.map(
                                                            (type) => (
                                                                <option
                                                                    key={
                                                                        type
                                                                    }
                                                                    value={
                                                                        type
                                                                    }
                                                                >
                                                                    {type}
                                                                </option>
                                                            )
                                                        )}
                                                    </select>
                                                </FormField>

                                                <FormField
                                                    id="consult-budget"
                                                    label="Estimated budget (optional)"
                                                    error={
                                                        errors.budget
                                                            ?.message
                                                    }
                                                >
                                                    <select
                                                        id="consult-budget"
                                                        {...register(
                                                            "budget"
                                                        )}
                                                        className="form-input"
                                                    >
                                                        <option value="">
                                                            Select budget
                                                        </option>

                                                        {budgets.map(
                                                            (budget) => (
                                                                <option
                                                                    key={
                                                                        budget
                                                                    }
                                                                    value={
                                                                        budget
                                                                    }
                                                                >
                                                                    {budget}
                                                                </option>
                                                            )
                                                        )}
                                                    </select>
                                                </FormField>

                                                <FormField
                                                    id="consult-timeline"
                                                    label="Expected timeline (optional)"
                                                    error={
                                                        errors
                                                            .timeline
                                                            ?.message
                                                    }
                                                    icon={
                                                        <CalendarClock
                                                            size={18}
                                                        />
                                                    }
                                                >
                                                    <select
                                                        id="consult-timeline"
                                                        {...register(
                                                            "timeline"
                                                        )}
                                                        className="form-input"
                                                    >
                                                        <option value="">
                                                            Select timeline
                                                        </option>

                                                        {timelines.map(
                                                            (
                                                                timeline
                                                            ) => (
                                                                <option
                                                                    key={
                                                                        timeline
                                                                    }
                                                                    value={
                                                                        timeline
                                                                    }
                                                                >
                                                                    {
                                                                        timeline
                                                                    }
                                                                </option>
                                                            )
                                                        )}
                                                    </select>
                                                </FormField>

                                                <FormField
                                                    id="consult-project-title"
                                                    label="Project title (optional)"
                                                    error={
                                                        errors
                                                            .projectTitle
                                                            ?.message
                                                    }
                                                    icon={
                                                        <FileText
                                                            size={18}
                                                        />
                                                    }
                                                >
                                                    <input
                                                        id="consult-project-title"
                                                        {...register(
                                                            "projectTitle"
                                                        )}
                                                        placeholder="Example: ADM mobile application"
                                                        className="form-input"
                                                    />
                                                </FormField>
                                            </div>

                                            <div className="mt-6">
                                                <FormField
                                                    id="consult-message"
                                                    label="Project description (required)"
                                                    error={
                                                        errors.message
                                                            ?.message
                                                    }
                                                    icon={
                                                        <MessageSquareText
                                                            size={18}
                                                        />
                                                    }
                                                >
                                                    <textarea
                                                        id="consult-message"
                                                        aria-required="true"
                                                        aria-invalid={Boolean(errors.message)}
                                                        aria-describedby={errors.message ? "consult-message-error" : undefined}
                                                        {...register(
                                                            "message"
                                                        )}
                                                        rows={8}
                                                        placeholder="Describe your goals, key features, challenges and expected outcome..."
                                                        className="form-input resize-none py-4"
                                                    />
                                                </FormField>
                                            </div>
                                        </motion.div>
                                    )}

                                    {currentStep === 3 && (
                                        <motion.div
                                            key="review-step"
                                            initial={{
                                                opacity: 0,
                                                x: 20,
                                            }}
                                            animate={{
                                                opacity: 1,
                                                x: 0,
                                            }}
                                            exit={{
                                                opacity: 0,
                                                x: -20,
                                            }}
                                        >
                                            <div className="mb-8">
                                                <h3 className="text-3xl font-black text-slate-900">
                                                    Review Your Request
                                                </h3>

                                                <p className="mt-3 text-slate-600">
                                                    Check your project details before sending a consultation request.
                                                </p>
                                            </div>

                                            <div className="rounded-3xl border border-blue-200 bg-blue-50 p-6 text-sm leading-6 text-blue-900">
                                                Documents cannot be uploaded through this form yet. You can share relevant files with the team after they follow up about your request.
                                            </div>
                                            <div className="mt-8 rounded-3xl border border-slate-200 bg-slate-50 p-6">
                                                <h4 className="font-bold text-slate-900">
                                                    Request Summary
                                                </h4>

                                                <div className="mt-5 grid gap-5 text-sm sm:grid-cols-2">
                                                    <SummaryItem
                                                        label="Name"
                                                        value={
                                                            formValues.fullName
                                                        }
                                                    />

                                                    <SummaryItem
                                                        label="Email"
                                                        value={
                                                            formValues.email
                                                        }
                                                    />

                                                    <SummaryItem
                                                        label="Project"
                                                        value={
                                                            formValues.projectTitle
                                                        }
                                                    />

                                                    <SummaryItem
                                                        label="Project type"
                                                        value={
                                                            formValues.projectType
                                                        }
                                                    />

                                                    <SummaryItem
                                                        label="Budget"
                                                        value={
                                                            formValues.budget
                                                        }
                                                    />

                                                    <SummaryItem
                                                        label="Timeline"
                                                        value={
                                                            formValues.timeline
                                                        }
                                                    />
                                                </div>
                                            </div>

                                            {submitError && (
                                                <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700" role="alert" aria-live="assertive">
                                                    {submitError}
                                                </div>
                                            )}
                                        </motion.div>
                                    )}
                                </AnimatePresence>

                                {/* Navigation */}

                                <div className="mt-10 flex flex-col-reverse gap-4 border-t border-slate-100 pt-8 sm:flex-row sm:items-center sm:justify-between">
                                    <button
                                        type="button"
                                        onClick={
                                            previousStep
                                        }
                                        disabled={Boolean(
                                            currentStep === 1 ||
                                            isSubmitting
                                        )}
                                        className="inline-flex items-center justify-center rounded-2xl border border-slate-200 px-6 py-4 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        <ArrowLeft
                                            size={18}
                                            className="mr-2"
                                        />

                                        Previous
                                    </button>

                                    {currentStep < 3 ? (
                                        <button
                                            type="button"
                                            onClick={
                                                nextStep
                                            }
                                            className="inline-flex items-center justify-center rounded-2xl bg-blue-600 px-7 py-4 font-semibold text-white transition hover:bg-blue-700"
                                        >
                                            Continue

                                            <ArrowRight
                                                size={18}
                                                className="ml-2"
                                            />
                                        </button>
                                    ) : (
                                        <button
                                            type="submit"
                                            disabled={Boolean(
                                                isSubmitting
                                            )}
                                            className="inline-flex items-center justify-center rounded-2xl bg-gradient-to-r from-blue-600 to-cyan-500 px-7 py-4 font-semibold text-white transition hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
                                        >
                                            {isSubmitting ? (
                                                <>
                                                    <LoaderCircle
                                                        size={
                                                            18
                                                        }
                                                        className="mr-2 animate-spin"
                                                    />

                                                    Submitting...
                                                </>
                                            ) : (
                                                <>
                                                    Submit Request

                                                    <ArrowRight
                                                        size={
                                                            18
                                                        }
                                                        className="ml-2"
                                                    />
                                                </>
                                            )}
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* Sidebar */}

                            <aside className="border-t border-slate-200 bg-slate-950 p-7 text-white lg:border-l lg:border-t-0 lg:p-9">
                                <h3 className="text-2xl font-black">
                                    Request review
                                </h3>

                                <p className="mt-4 leading-7 text-slate-400">
                                    Your request is received for review. No appointment is booked by this form.
                                </p>

                                <div className="mt-9 space-y-7">
                                    {[
                                        {
                                            number: "01",
                                            title:
                                                "Review",
                                            text:
                                                "The team can review the information you shared.",
                                        },
                                        {
                                            number: "02",
                                            title:
                                                "Follow-up",
                                            text:
                                                "The team may follow up using the contact details you provided.",
                                        },
                                        {
                                            number: "03",
                                            title:
                                                "Discussion, if useful",
                                            text:
                                                "A discussion can clarify requirements, goals and options.",
                                        },
                                        {
                                            number: "04",
                                            title:
                                                "Possible next steps",
                                            text:
                                                "Scope, timing and cost can be discussed when relevant.",
                                        },
                                    ].map((item) => (
                                        <div
                                            key={item.number}
                                            className="flex gap-4"
                                        >
                                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-sm font-black">
                                                {item.number}
                                            </span>

                                            <div>
                                                <h4 className="font-bold">
                                                    {item.title}
                                                </h4>

                                                <p className="mt-2 text-sm leading-6 text-slate-400">
                                                    {item.text}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                <div className="mt-10 rounded-2xl border border-white/10 bg-white/5 p-5">
                                    <p className="text-sm leading-6 text-slate-300">
                                        Your contact details and project information are used to review your consultation request.
                                    </p>
                                    <Link href="/privacy-policy" className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-blue-200 underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-200">Privacy Policy</Link>
                                </div>
                            </aside>
                        </div>
                    </form>
                </div>
            </div>

            <style jsx global>{`
        .form-input {
          min-height: 3.5rem;
          width: 100%;
          border-radius: 1rem;
          border: 1px solid rgb(226 232 240);
          background: white;
          padding-left: 1rem;
          padding-right: 1rem;
          color: rgb(15 23 42);
          outline: none;
          transition:
            border-color 150ms,
            box-shadow 150ms;
        }

        .form-input:focus {
          border-color: rgb(59 130 246);
          box-shadow: 0 0 0 4px
            rgb(59 130 246 / 0.1);
        }
      `}</style>
        </section>
    );
}

interface FormFieldProps {
    id: string;
    label: string;
    error?: string;
    icon?: React.ReactNode;
    children: React.ReactNode;
}

function FormField({
    id,
    label,
    error,
    icon,
    children,
}: FormFieldProps) {
    return (
        <div>
            <label htmlFor={id} className="flex items-center gap-2 font-bold text-slate-900">
                {icon && (
                    <span className="text-blue-600">
                        {icon}
                    </span>
                )}

                {label}
            </label>

            <div className="mt-3">
                {children}
            </div>

            {error && (
                <p id={`${id}-error`} className="mt-2 text-sm font-medium text-red-600" role="alert">
                    {error}
                </p>
            )}
        </div>
    );
}

function SummaryItem({
    label,
    value,
}: {
    label: string;
    value?: string;
}) {
    return (
        <div>
            <p className="font-medium text-slate-400">
                {label}
            </p>

            <p className="mt-1 wrap-break-words font-bold text-slate-800">
                {value || "Not provided"}
            </p>
        </div>
    );
}
