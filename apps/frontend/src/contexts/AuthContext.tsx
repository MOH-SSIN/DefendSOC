
import { createContext } from "react";
import type { Dispatch, SetStateAction } from "react";

import type { User } from "@/features/auth/types/auth.types";
import type {
    LoginCredentials,
    LoginResponse,
} from "@/features/auth/services/auth.service";

export interface AuthContextType {
    user: User | null;
    setUser: Dispatch<SetStateAction<User | null>>;

    isAuthenticated: boolean;
    isLoading: boolean;

    login: (credentials: LoginCredentials) => Promise<LoginResponse>;
    logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | null>(null);


/*
  info : Pour bénéficier de toutes les possibilités du useState de React,
    comme ca
    setUser(updatedUser);
    et 
    setUser((previousUser) => ({
      ...previousUser!,
      username: "Mohcine",
    }));
    on a utlise : Dispatch<SetStateAction<User | null>>;
*/