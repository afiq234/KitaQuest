import { RequestError } from "@/domain";

export interface HttpClientOptions {
  /** API root, e.g. "/api" or "https://node.example.com/api" */
  baseUrl: string;
  /** current bearer token (null when signed out) */
  getToken: () => string | null;
  /** called when the backend says the token is no longer valid */
  onUnauthorized?: () => void;
  fetchImpl?: typeof fetch;
}

type Query = Record<string, string | number | boolean | undefined | null>;

/** Thin JSON-over-HTTP client. The only place that knows about fetch, headers and status codes. */
export class HttpClient {
  constructor(private readonly options: HttpClientOptions) {}

  get<T>(path: string, query?: Query): Promise<T> {
    return this.request<T>("GET", path + toQueryString(query));
  }

  post<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>("POST", path, body);
  }

  private async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const headers: Record<string, string> = { Accept: "application/json" };
    const token = this.options.getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body !== undefined) headers["Content-Type"] = "application/json";

    let response: Response;
    try {
      response = await (this.options.fetchImpl ?? fetch)(`${this.options.baseUrl}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new RequestError("Can't reach the server. Check your connection and try again.", 0);
    }

    if (response.status === 204) return undefined as T;
    const payload: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      if (response.status === 401 && token) this.options.onUnauthorized?.();
      const message = (payload as { error?: string } | null)?.error ?? `Request failed (${response.status})`;
      throw new RequestError(humanize(message), response.status);
    }
    return payload as T;
  }
}

function toQueryString(query?: Query): string {
  if (!query) return "";
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
  const text = params.toString();
  return text ? `?${text}` : "";
}

const humanize = (message: string) => message.charAt(0).toUpperCase() + message.slice(1);
