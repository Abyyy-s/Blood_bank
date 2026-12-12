/**
 * Life Link - Canonical IAM & Authentication TypeScript Types.
 */

export type UserRole = "Admin" | "Staff" | "Hospital";

export interface User {
  id: number;
  email: string;
  name: string;
  role: UserRole;
  facility_id?: number | null;
  is_active: boolean;
  contact_number?: string | null;
}

export type AuthStatus =
  | "UNKNOWN"
  | "AUTHENTICATING"
  | "AUTHENTICATED"
  | "UNAUTHENTICATED"
  | "AUTH_ERROR";

export type AuthErrorCode =
  | "VALIDATION_ERROR"
  | "AUTHENTICATION_ERROR"
  | "AUTHORIZATION_ERROR"
  | "CSRF_ERROR"
  | "NETWORK_ERROR"
  | "SERVER_ERROR"
  | "UNKNOWN_ERROR";

export interface ApiErrorPayload {
  error?: {
    code?: string;
    message?: string;
    details?: Record<string, unknown>;
  };
  message?: string;
}

export class NormalizedApiError extends Error {
  code: AuthErrorCode;
  details?: Record<string, unknown>;
  status?: number;

  constructor(
    message: string,
    code: AuthErrorCode = "UNKNOWN_ERROR",
    status?: number,
    details?: Record<string, unknown>
  ) {
    super(message);
    this.name = "NormalizedApiError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}
