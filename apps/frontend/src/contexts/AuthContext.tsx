
import { createContext } from "react";
import type { Dispatch, SetStateAction } from "react";

import type { User } from "@/features/auth/types/auth.types";
import type {
    LoginCredentials,
    LoginResponse,
    VerifyLogin2faCredentials,
    VerifyLogin2faResponse,
} from "@/features/auth/types/auth.types";

export interface AuthContextType {
    user: User | null;
    setUser: Dispatch<SetStateAction<User | null>>;

    isAuthenticated: boolean;
    isLoading: boolean;

    login: (credentials: LoginCredentials) => Promise<LoginResponse>;

    verifyTwoFactor: (
        credentials: VerifyLogin2faCredentials
      ) => Promise<VerifyLogin2faResponse>;

    logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | null>(null);
