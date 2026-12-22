import { NextRequest } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { ApiResponse } from "@/lib/api/api-response";
import { handleApiError } from "@/lib/api/error-handler";
import { requirePermission } from "@/lib/auth/require-auth";
import { PERMISSIONS } from "@/constants/permissions";
import leadService from "@/services/lead.service";

const NoteSchema = z.object({ note: z.string().trim().min(1, "Note cannot be empty.").max(5000, "Note cannot exceed 5000 characters.") });

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    await connectDB();
    const user = await requirePermission(request, PERMISSIONS.LEAD_UPDATE);
    const { id } = await params;
    const { note } = NoteSchema.parse(await request.json());
    const lead = await leadService.addNote(id, note, user._id.toString());
    return ApiResponse.success(lead, "Lead note added successfully.");
  } catch (error) {
    return handleApiError(error);
  }
}
