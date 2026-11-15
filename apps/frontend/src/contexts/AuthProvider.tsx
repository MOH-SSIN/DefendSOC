import { useEffect, useState, type ReactNode } from "react";
import type { User } from "@/features/auth/types/auth.types";

import {
    login as loginService,
    logout as logoutService,
    getMe,
} from "@/features/auth/services/auth.service";

import type { LoginCredentials } from "@/features/auth/services/auth.service";
import { AuthContext } from "./AuthContext";

interface AuthProviderProps
{
	children: ReactNode;
}

export function AuthProvider( {children }: AuthProviderProps)
{
	//etat global dyl USer
	const [user, setUser] = useState<User | null>(null);

	//verification initiale dyl session
	const [isLoading, setIsLoading] = useState(true);

	//si une session existe au demarrage(montage)
	useEffect(() => {

		const restoreSession = async () => {
			try
			{
				const currentUser = await getMe();
				setUser(currentUser);
			}
			catch
			{
				setUser(null);
			}
			finally
			{
				setIsLoading(false);
			}
		};
		void restoreSession();
	}, []);

	//wach si user est connecté
	const isAuthenticated = user !== null;

	// Connexion
	const login = async (credentials: LoginCredentials) => {
		
		const result = await loginService(credentials);
		
		if ("user" in result)
		{
			const currentUser = await getMe();
			setUser(currentUser);
		}
        else
		{
            // Le login nécessite une vérification 2FA
            setUser(null);
        }

		return result;
	}

	// Deconnexion
	    const logout = async (): Promise<void> => {
        await logoutService();
        setUser(null);
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                setUser,
                isAuthenticated,
                isLoading,
                login,
                logout,
            }}
		>
            {children}
        </AuthContext.Provider>
    );
}