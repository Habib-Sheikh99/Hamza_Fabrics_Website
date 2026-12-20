import { logger } from "@/lib/logger";

export interface ActionResult<T = undefined> {
  ok: boolean;
  /** Safe, human-readable message. Never contains internal details. */
  message?: string;
  /** Field-level validation errors, keyed by field name. */
  fieldErrors?: Record<string, string>;
  data?: T;
}

const GENERIC_MESSAGE = "Something went wrong. Please try again, or contact us if it keeps happening.";

/**
 * Database functions raise messages prefixed with "HF:" when the text is safe to
 * show to customers. Everything else is logged server-side and replaced with a
 * generic message so internal details are never exposed.
 */
export function toSafeMessage(error: { message?: string } | null | undefined, context: string): string {
  const message = error?.message ?? "";
  if (message.startsWith("HF:")) return message.slice(3).trim();
  logger.error(`${context}: ${message || "unknown error"}`);
  return GENERIC_MESSAGE;
}

export function fail<T = undefined>(message: string, fieldErrors?: Record<string, string>): ActionResult<T> {
  return { ok: false, message, fieldErrors };
}
