export type AppErrorCode = "invalid" | "unauthorized" | "forbidden" | "not_found" | "conflict";

/** Expected failure of a use case. Controllers map `code` to a transport status. */
export class AppError extends Error {
  constructor(
    readonly code: AppErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export const invalid = (message: string) => new AppError("invalid", message);
export const unauthorized = (message = "Sign in first") => new AppError("unauthorized", message);
export const forbidden = (message = "You are not allowed to do that") => new AppError("forbidden", message);
export const notFound = (message = "Not found") => new AppError("not_found", message);
export const conflict = (message: string) => new AppError("conflict", message);

/** First zod issue as a readable message. */
export function firstIssue(error: { issues: { message: string }[] }, fallback: string): string {
  return error.issues[0]?.message ?? fallback;
}
