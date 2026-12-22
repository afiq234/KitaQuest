/** Input the user must fix (shown next to the form). */
export class ValidationError extends Error {
  constructor(
    message: string,
    readonly field?: string,
  ) {
    super(message);
    this.name = "ValidationError";
  }
}

/** Anything the backend refused or could not do. `status` mirrors HTTP semantics without depending on HTTP. */
export class RequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "RequestError";
  }

  get isUnauthorized() {
    return this.status === 401;
  }
}

export const errorMessage = (err: unknown, fallback = "Something went wrong"): string =>
  err instanceof Error && err.message ? err.message : fallback;
