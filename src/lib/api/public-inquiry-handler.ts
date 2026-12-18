import { NextRequest } from "next/server";
import { ZodError, ZodType } from "zod";

import { enforceSameOrigin } from "@/lib/security/same-origin";
import { ApiError } from "@/lib/api/api-error";

export const PUBLIC_INQUIRY_MAX_BODY_BYTES = 16 * 1024;

async function readLimitedBody(request: NextRequest) {
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > PUBLIC_INQUIRY_MAX_BODY_BYTES) {
        await reader.cancel();
        throw new ApiError(413, "Request is too large.");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(body);
}

type PublicInquiryHandlerOptions<T> = {
  schema: ZodType<T>;
  action: "contact" | "consultation";
  isLimited: (request: NextRequest, action: "contact" | "consultation") => Promise<boolean>;
  submit: (data: T, submissionKey?: string) => Promise<unknown>;
  afterSubmit?: (result: unknown) => Promise<void>;
};

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function createPublicInquiryHandler<T>(options: PublicInquiryHandlerOptions<T>) {
  return async function POST(request: NextRequest) {
    try {
      enforceSameOrigin(request, { requireOrigin: true });

      const contentLength = Number(request.headers.get("content-length"));
      if (Number.isFinite(contentLength) && contentLength > PUBLIC_INQUIRY_MAX_BODY_BYTES) {
        return Response.json({ success: false, message: "Request is too large." }, { status: 413 });
      }

      if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
        return Response.json({ success: false, message: "Invalid request." }, { status: 415 });
      }

      const submissionKey = request.headers.get("idempotency-key")?.trim();
      if (submissionKey && !UUID_PATTERN.test(submissionKey)) {
        return Response.json({ success: false, message: "Invalid request." }, { status: 400 });
      }

      if (await options.isLimited(request, options.action)) {
        return Response.json({ success: false, message: "Too many requests. Please try again later." }, { status: 429 });
      }

      const bodyText = await readLimitedBody(request);

      let body: unknown;
      try {
        body = JSON.parse(bodyText);
      } catch {
        return Response.json({ success: false, message: "Invalid request." }, { status: 400 });
      }

      const data = options.schema.parse(body);
      if (data && typeof data === "object" && "websiteUrl" in data && data.websiteUrl) {
        // Honeypot submissions receive a generic success and are never persisted.
        return Response.json({ success: true, message: "Your request has been received." }, { status: 202 });
      }

      const result = await options.submit(data, submissionKey);
      if (options.afterSubmit) {
        try {
          await options.afterSubmit(result);
        } catch {
          // Lead persistence is authoritative; mail state can be repaired by the durable retry worker.
          console.error("[public-inquiry] Notification processing is pending.");
        }
      }
      return Response.json({ success: true, message: "Your request has been received." }, { status: 201 });
    } catch (error) {
      if (error instanceof ApiError) {
        return Response.json({ success: false, message: error.message }, { status: error.statusCode });
      }
      if (error instanceof ZodError) {
        return Response.json({ success: false, message: "Please check the submitted details and try again." }, { status: 400 });
      }

      // Avoid logging inquiry contents, database errors, or provider metadata.
      console.error("[public-inquiry] Submission could not be persisted.");
      return Response.json({ success: false, message: "We could not submit your request. Please try again." }, { status: 500 });
    }
  };
}
