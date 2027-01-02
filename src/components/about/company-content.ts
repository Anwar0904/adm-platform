export const companyMediaPoster = "/about/company-media-poster.svg";

export const companyContent = {
    introduction:
        "Arazi Digital Media brings together Technology, Marketing, AI and Data as connected capabilities.",
    overviewHeading: "Building What's Next for the Digital Economy.",
    overviewDescription:
        "We bring technology, marketing, artificial intelligence and data together as connected capabilities to address evolving digital challenges.",
    selectedWorkHeading: "IDEAS INTO ACTION",
    selectedWork:
        "Explore work published in ADM's portfolio. No unverified project outcomes, client claims or performance statistics are presented here.",
    closing: {
        heading: "Let's Build What's Next.",
        description:
            "Have a challenge, an idea or an opportunity in mind? Let's explore what we can build together.",
    },
} as const;

export const companyCapabilities = [
    {
        id: "technology",
        number: "01",
        label: "TECHNOLOGY",
        title: "Technology",
        description:
            "Building digital foundations and technology-driven solutions.",
        mediaPosition: "left",
    },
    {
        id: "marketing",
        number: "02",
        label: "MARKETING",
        title: "Marketing",
        description:
            "Connecting businesses with audiences through meaningful digital experiences.",
        mediaPosition: "right",
    },
    {
        id: "artificial-intelligence",
        number: "03",
        label: "AI",
        title: "Artificial Intelligence",
        description:
            "Exploring intelligent systems and practical applications of artificial intelligence.",
        mediaPosition: "left",
    },
    {
        id: "data",
        number: "04",
        label: "DATA",
        title: "Data",
        description:
            "Supporting informed thinking and data-driven business opportunities.",
        mediaPosition: "right",
    },
] as const;

const filmId = "M4c_lUHdhUQ";

export const corporateFilm = {
    title: "Arazi Digital Media — Official Corporate Brand Film",
    description: "See how Arazi Digital Media brings technology, marketing, AI and data together to build what’s next for the digital economy.",
    posterAlt: "Arazi Digital Media corporate film — Building What's Next for the Digital Economy",
    url: `https://www.youtube.com/watch?v=${filmId}`,
    embedUrl: `https://www.youtube-nocookie.com/embed/${filmId}?autoplay=0&controls=1&playsinline=1&cc_load_policy=1&cc_lang_pref=en&hl=en`,
    thumbnailUrl: `https://i.ytimg.com/vi/${filmId}/hqdefault.jpg`,
} as const;
