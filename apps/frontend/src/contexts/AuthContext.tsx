import { createContext } from "react";

export interface AuthUser {
  id: string;
  username: string;
  email: string;
  avatarUrl: string | null;
}

export interface AuthContextType {
  user: AuthUser | null;
  isAuthenticated: boolean;
  login: (user: AuthUser) => void;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(
  undefined
);
