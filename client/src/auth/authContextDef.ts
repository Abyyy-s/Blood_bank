import { createContext } from "react";
import { User, AuthStatus } from "./types";
import { LoginPayload } from "@/api/authApi";

export interface AuthContextType {
  status: AuthStatus;
  user: User | null;
  error: string | null;
  login: (credentials: LoginPayload) => Promise<User>;
  logout: () => Promise<void>;
  recheckSession: () => Promise<void>;
  isAuthenticated: boolean;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);
