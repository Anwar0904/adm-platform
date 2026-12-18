// src/app/api/public/services/route.ts

import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import PublicContentService from "@/services/public-content.service";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
    try {
        await connectDB();

        const result =
            await PublicContentService.getServices({
                page: 1,
                limit: 100,
            });
        const services = result.services;

        return NextResponse.json(
            {
                success: true,
                data: services,
            },
            {
                status: 200,
                headers: {
                    "Cache-Control":
                        "no-store, max-age=0",
                },
            }
        );
    } catch (error) {
        console.error(
            "Public services API error:",
            error
        );

        return NextResponse.json(
            {
                success: false,
                message:
                    "Failed to load services.",
            },
            {
                status: 500,
            }
        );
    }
}
