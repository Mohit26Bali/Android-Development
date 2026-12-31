/**
 * ApiError.ts: the one error type the app throws when a call to the backend goes wrong.
 *
 * Layer:   service
 * Used by: api.ts (creates it), hooks such as useLogin.ts (catch it and read `message` and `fieldErrors`)
 * Why:     the backend always answers errors as {status, message, fieldErrors} with plain sentences,
 *          so a hook can show `message` as it is, or put each `fieldErrors` entry under its field.
 *          Screens never see raw HTTP details.
 */
export class ApiError extends Error {
  /** HTTP status from the backend (400, 401, 404, 409...). 0 means no answer arrived at all. */
  readonly status: number;

  /** Messages per form field, e.g. { password: "Add an uppercase letter" }. Empty when there are none. */
  readonly fieldErrors: Record<string, string>;

  /** The technical reason when no answer arrived (for example "Network request failed"). For developers, shown on development builds only. */
  readonly detail: string;

  constructor(status: number, message: string, fieldErrors: Record<string, string> = {}, detail = "") {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
    this.detail = detail;
  }
}

/** A message that is safe to show for any caught error. A bug in our own code gets a generic sentence. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  return "Something went wrong. Please try again.";
}
