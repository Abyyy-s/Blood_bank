import { apiClient, setCsrfToken } from "./apiClient";
import { User, UserRole } from "@/auth/types";

export interface LoginPayload {
  email: string;
  password: string;
  role?: UserRole;
}

export interface LoginResponse {
  message: string;
  user: User;
  csrf_token: string;
}

export interface MeResponse {
  csrf_token?: string;
  user: User;
}

export interface ProfileResponse {
  profile: User & {
    facility_name?: string;
    facility_type?: string;
  };
}

export async function loginApi(payload: LoginPayload): Promise<LoginResponse> {
  const res = await apiClient<LoginResponse>("/api/v1/auth/login", {
    method: "POST",
    body: payload,
  });

  if (res.csrf_token) {
    setCsrfToken(res.csrf_token);
  }

  return res;
}

export async function logoutApi(): Promise<{ message: string }> {
  try {
    const res = await apiClient<{ message: string }>("/api/v1/auth/logout", {
      method: "POST",
    });
    setCsrfToken(null);
    return res;
  } catch (err) {
    setCsrfToken(null);
    throw err;
  }
}

export async function getMeApi(): Promise<MeResponse> {
  const session = await apiClient<MeResponse>("/api/v1/auth/me", {
    method: "GET",
  });
  if (session.csrf_token) setCsrfToken(session.csrf_token);
  return session;
}

export async function getProfileApi(): Promise<ProfileResponse> {
  return apiClient<ProfileResponse>("/api/v1/auth/profile", {
    method: "GET",
  });
}
