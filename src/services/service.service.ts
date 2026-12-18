import { SortOrder, Types } from "mongoose";

import { Service } from "@/models/service.model";

import ServiceRepository from "@/repositories/service.repository";

import { ApiError } from "@/lib/api/api-error";
import { findEditorialPlaceholder, hasEditorialText, validatePublishedContent } from "@/lib/content/publication-readiness";

import {
    CONTENT_STATUS,
    ContentStatus,
} from "@/enums";

import {
    CreateServiceInput,
    UpdateServiceInput,
    ServiceQuery,
} from "@/types/service-management";

class ServiceService {
    async getServices(query: ServiceQuery) {
        const page = Number(query.page ?? 1);

        const limit = Number(query.limit ?? 10);

        const filter: Record<string, unknown> = {
            isDeleted: false,
        };

        if (query.search) {
            filter.$text = {
                $search: query.search,
            };
        }

        if (query.status) {
            filter.status = query.status;
        }

        if (query.author) {
            filter.author = new Types.ObjectId(
                query.author
            );
        }

        if (
            query.featured !== undefined
        ) {
            filter.featured =
                query.featured;
        }

        let sort: Record<
            string,
            SortOrder
        > = {
            createdAt: -1,
        };

        if (query.sort) {
            const field =
                query.sort.replace(
                    "-",
                    ""
                );

            sort = {
                [field]:
                    query.sort.startsWith(
                        "-"
                    )
                        ? -1
                        : 1,
            };
        }

        const [services, total] =
            await Promise.all([
                ServiceRepository.getServices(
                    filter,
                    page,
                    limit,
                    sort
                ),

                ServiceRepository.countServices(
                    filter
                ),
            ]);

        return {
            services,

            pagination: {
                page,

                limit,

                total,

                totalPages:
                    Math.ceil(
                        total / limit
                    ),
            },
        };
    }

    async getServiceById(
        id: string
    ) {
        const service =
            await ServiceRepository.findById(
                id
            );

        if (
            !service ||
            service.isDeleted
        ) {
            throw new ApiError(
                404,
                "Service not found."
            );
        }

        return service;
    }

    async createService(
        data: CreateServiceInput,
        userId: string
    ) {
        if (data.status === CONTENT_STATUS.PUBLISHED) this.assertPublicationReady(data);

        return ServiceRepository.create({
            ...data,
            slug: data.slug,

            author:
                new Types.ObjectId(userId),

            featuredImage:
                data.featuredImage
                    ? new Types.ObjectId(
                        data.featuredImage
                    )
                    : null,

            gallery:
                data.gallery?.map(
                    (id) =>
                        new Types.ObjectId(
                            id
                        )
                ) ?? [],

            status:
                (data.status ??
                    CONTENT_STATUS.DRAFT) as ContentStatus,

            featured:
                data.featured ??
                false,

            sortOrder:
                data.sortOrder ?? 0,

            createdBy:
                new Types.ObjectId(userId),

            updatedBy:
                new Types.ObjectId(userId),

            isDeleted: false,

            deletedAt: null,
        });
    }

    async updateService(
        id: string,
        data: UpdateServiceInput,
        userId: string
    ) {
        const service =
            await Service.findById(id);

        if (
            !service ||
            service.isDeleted
        ) {
            throw new ApiError(
                404,
                "Service not found."
            );
        }



        Object.assign(
            service,
            data
        );

        if (data.slug) service.slug = data.slug;

        if (service.status === CONTENT_STATUS.PUBLISHED) {
            this.assertPublicationReady(service.toObject() as unknown as Record<string, unknown>);
        }

        if (
            data.featuredImage !==
            undefined
        ) {
            service.featuredImage =
                data.featuredImage
                    ? new Types.ObjectId(
                        data.featuredImage
                    )
                    : null;
        }

        if (data.gallery) {
            service.gallery =
                data.gallery.map(
                    (id) =>
                        new Types.ObjectId(
                            id
                        )
                );
        }

        service.updatedBy =
            new Types.ObjectId(userId);

        await service.save();

        return service;
    }

    async deleteService(
        id: string
    ) {
        const service =
            await Service.findById(id);

        if (!service) {
            throw new ApiError(
                404,
                "Service not found."
            );
        }

        if (service.isDeleted) {
            throw new ApiError(
                400,
                "Service already deleted."
            );
        }

        service.isDeleted = true;

        service.deletedAt =
            new Date();

        await service.save();

        return true;
    }

    async restoreService(
        id: string
    ) {
        const service =
            await Service.findById(id);

        if (!service) {
            throw new ApiError(
                404,
                "Service not found."
            );
        }

        service.isDeleted = false;

        service.deletedAt = null;

        await service.save();

        return service;
    }

    async changeStatus(
        id: string,
        status: ContentStatus
    ) {
        const service =
            await Service.findById(id);

        if (!service) {
            throw new ApiError(
                404,
                "Service not found."
            );
        }

        if (status === CONTENT_STATUS.PUBLISHED) {
            this.assertPublicationReady(service.toObject() as unknown as Record<string, unknown>);
        }

        service.status = status;

        await service.save();

        return service;
    }

    private assertPublicationReady(service: Record<string, unknown>) {
        const seo = service.seo as Record<string, unknown> | undefined;
        const missing = ["title", "shortDescription", "content"].filter((field) => !hasEditorialText(service[field]));
        if (typeof service.shortDescription === "string" && service.shortDescription.trim().length < 10) missing.push("shortDescription (at least 10 characters)");
        if (typeof service.content === "string" && service.content.replace(/<[^>]*>/g, " ").trim().length < 20) missing.push("content (at least 20 characters)");
        if (!seo || !hasEditorialText(seo.metaTitle) || !hasEditorialText(seo.metaDescription)) missing.push("seo.metaTitle / seo.metaDescription");
        const issues = validatePublishedContent(service, ["title", "shortDescription", "content"]);
        const titleIssue = findEditorialPlaceholder(seo?.metaTitle);
        const descriptionIssue = findEditorialPlaceholder(seo?.metaDescription);
        if (titleIssue) issues["seo.metaTitle"] = titleIssue;
        if (descriptionIssue) issues["seo.metaDescription"] = descriptionIssue;
        const messages = Object.entries(issues).map(([field, message]) => `${field}: ${message}`);
        if (missing.length || messages.length) throw new ApiError(400, `Published service is not publication-ready. ${missing.length ? `Complete: ${missing.join(", ")}. ` : ""}${messages.join(" ")}`.trim());
    }

    async toggleFeatured(
        id: string,
        featured: boolean
    ) {
        const service =
            await Service.findById(id);

        if (!service) {
            throw new ApiError(
                404,
                "Service not found."
            );
        }

        service.featured =
            featured;

        await service.save();

        return service;
    }
}

const serviceService = new ServiceService();
export default serviceService;
