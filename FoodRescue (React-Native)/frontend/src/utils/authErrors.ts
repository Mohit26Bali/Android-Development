// Turns an error from login or sign-up into what the form should show.
//   - messages about single fields go under those fields
//   - everything else is one message at the top of the form
import { ApiError } from "../services/ApiError";

export interface FormErrors {
  formError: string | null;
  fieldErrors: Record<string, string>;
}

export function describeAuthError(error: unknown): FormErrors {
  if (error instanceof ApiError) {
    if (Object.keys(error.fieldErrors).length > 0) {
      // The backend's top line ("Please check the highlighted fields") adds nothing here
      return { formError: null, fieldErrors: error.fieldErrors };
    }
    return { formError: error.message, fieldErrors: {} };
  }
  return { formError: "Something went wrong. Please try again.", fieldErrors: {} };
}
