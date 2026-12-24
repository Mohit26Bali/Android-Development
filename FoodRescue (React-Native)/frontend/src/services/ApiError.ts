// The one error type the app throws for anything that goes wrong when calling the backend.
// Screens catch it and show `message` to the user, so the message is always readable.

export class ApiError extends Error {
  // HTTP status from the backend (400, 401, 404, 409...). 0 means no answer arrived at all
  // (server off, wrong address, no Wi-Fi, or too slow).
  readonly status: number;

  // Messages per form field, e.g. { quantity: "Quantity must be at least 1" }.
  // Only filled for validation errors (400). Empty otherwise.
  readonly fieldErrors: Record<string, string>;

  constructor(status: number, message: string, fieldErrors: Record<string, string> = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

// Gives a message that is safe to show for any caught error.
// If it is not an ApiError (a bug in our own code), show a generic text instead of technical details.
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  return "Something went wrong. Please try again.";
}
