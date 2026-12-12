import { NormalizedApiError, AuthErrorCode, ApiErrorPayload } from "@/auth/types";

let currentCsrfToken: string | null = null;

export function setCsrfToken(token: string | null): void {
  currentCsrfToken = token;
}

export function getCsrfToken(): string | null {
  return currentCsrfToken;
}

export interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
}

function mapStatusToErrorCode(status: number): AuthErrorCode {
  if (status === 400) return "VALIDATION_ERROR";
  if (status === 401) return "AUTHENTICATION_ERROR";
  if (status === 403) return "AUTHORIZATION_ERROR";
  if (status >= 500) return "SERVER_ERROR";
  return "UNKNOWN_ERROR";
}

export async function apiClient<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  const { method = "GET", headers = {}, body, ...customConfig } = options;

  const requestHeaders: Record<string, string> = {
    "Accept": "application/json",
    ...(headers as Record<string, string>),
  };

  if (body !== undefined) {
    requestHeaders["Content-Type"] = "application/json";
  }

  // Inject CSRF token on mutations (POST, PUT, DELETE)
  const normalizedMethod = method.toUpperCase();
  if (
    currentCsrfToken &&
    ["POST", "PUT", "DELETE", "PATCH"].includes(normalizedMethod)
  ) {
    requestHeaders["X-CSRF-Token"] = currentCsrfToken;
  }

  const config: RequestInit = {
    method: normalizedMethod,
    headers: requestHeaders,
    credentials: "include", // Essential for HttpOnly Flask session cookie
    body: body !== undefined ? JSON.stringify(body) : undefined,
    ...customConfig,
  };

  try {
    const response = await fetch(endpoint, config);

    // Handle 204 No Content
    if (response.status === 204) {
      return {} as T;
    }

    if (!response.ok) {
      const errorData = (await response.json().catch(() => ({}))) as ApiErrorPayload & Record<string, unknown>;
      const message =
        (typeof errorData.error === "string" ? errorData.error : errorData.error?.message) ||
        (typeof errorData.message === "string" ? errorData.message : "") ||
        `Request failed with status ${response.status}`;
      const code = mapStatusToErrorCode(response.status);
      throw new NormalizedApiError(
        message,
        code,
        response.status,
        errorData.error?.details || (errorData.details as Record<string, unknown> | undefined)
      );
    }

    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof NormalizedApiError) {
      throw error;
    }
    throw new NormalizedApiError(
      "Unable to reach Life Link server. Check network connectivity.",
      "NETWORK_ERROR",
      0
    );
  }
}

apiClient.get = <T>(endpoint: string, options?: RequestOptions): Promise<T> =>
  apiClient<T>(endpoint, { ...options, method: "GET" });

apiClient.post = <T>(endpoint: string, body?: unknown, options?: RequestOptions): Promise<T> =>
  apiClient<T>(endpoint, { ...options, method: "POST", body });

apiClient.put = <T>(endpoint: string, body?: unknown, options?: RequestOptions): Promise<T> =>
  apiClient<T>(endpoint, { ...options, method: "PUT", body });

apiClient.delete = <T>(endpoint: string, options?: RequestOptions): Promise<T> =>
  apiClient<T>(endpoint, { ...options, method: "DELETE" });
