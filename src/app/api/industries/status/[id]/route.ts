import { NextRequest } from "next/server";

import { ApiResponse } from "@/lib/api/api-response";
import { handleApiError } from "@/lib/api/error-handler";

import {
    requirePermission,
} from "@/lib/auth/require-auth";

import IndustryService from "@/services/industry.service";

import { StatusSchema } from "@/validators/status.validator";

import { PERMISSIONS } from "@/constants/permissions";
import { revalidateIndustrySurfaces } from "@/lib/industries/revalidate-industry-surfaces";

type Params = {
    params: Promise<{
        id: string;
    }>;
};

export async function PATCH(
    request: NextRequest,
    { params }: Params
) {
    try {
        await requirePermission(
            request,
            PERMISSIONS.INDUSTRY_UPDATE
        );

        const body =
            await request.json();

        const data =
            StatusSchema.parse(body);

        const { id } =
            await params;

        const industry =
            await IndustryService.changeStatus(
                id,
                data.status
            );

        revalidateIndustrySurfaces([industry.slug]);

        return ApiResponse.success(
            industry
        );
    } catch (error) {
        return handleApiError(error);
    }
}
