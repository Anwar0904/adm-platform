export type AdminApiEnvelope<T> = {
  success: boolean;
  message?: string;
  data: T;
};

function nonJsonResponseMessage(response: Response, fallback: string) {
  if (response.status === 401) return "Your admin session may have expired. Sign in again and retry.";
  if (response.status === 403) return "You do not have permission to perform this action.";
  if (response.status === 404) return "The requested admin API route was not found. Reload the page and retry.";
  return `${fallback} The server returned a non-JSON response (HTTP ${response.status}); the session or API route may be unavailable.`;
}

export async function readAdminApiResponse<T>(response: Response, fallback: string): Promise<AdminApiEnvelope<T>> {
  const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
  if (!contentType.includes("application/json") && !contentType.includes("application/problem+json")) {
    throw new Error(nonJsonResponseMessage(response, fallback));
  }

  let result: unknown;
  try {
    result = await response.json();
  } catch {
    throw new Error(`${fallback} The API returned invalid JSON (HTTP ${response.status}).`);
  }

  if (typeof result !== "object" || result === null || !("success" in result)) {
    throw new Error(`${fallback} The API response had an unexpected format.`);
  }

  const envelope = result as AdminApiEnvelope<T>;
  if (!response.ok || !envelope.success) {
    throw new Error(typeof envelope.message === "string" && envelope.message.trim() ? envelope.message : `${fallback} (HTTP ${response.status}).`);
  }

  return envelope;
}
