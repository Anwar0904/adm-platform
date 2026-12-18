import { timingSafeEqual } from "node:crypto";

export function hasValidCronAuthorization(header: string | null, expectedSecret: string | undefined) {
  const expected = expectedSecret?.trim();
  const supplied = header?.replace(/^Bearer\s+/i, "").trim();
  if (!expected || !supplied) return false;
  const left = Buffer.from(expected);
  const right = Buffer.from(supplied);
  return left.length === right.length && timingSafeEqual(left, right);
}
