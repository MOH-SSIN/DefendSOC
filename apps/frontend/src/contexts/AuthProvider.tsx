import { useEffect, useState, type ReactNode } from "react";
import type { User } from "@/features/auth/types/auth.types";
import { showToast } from "@/components/ui/toast";
import { setSessionExpiredHandler } from "@/lib/api";

import {
    login as loginService,
    logout as logoutService,
    getMe,
	loginWithTwoFactor as loginWithTwoFactorService,
} from "@/features/auth/services/auth.service";

import type {
	LoginCredentials,
	VerifyLogin2faCredentials,
	VerifyLogin2faResponse,
} from "@/features/auth/types/auth.types";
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

	useEffect(() => {
		setSessionExpiredHandler(() =>
			{
				if (user === null)
					return;

				setUser(null);

				showToast.error(
					"Your session has expired. Please log in again."
				);
			});

			return () =>
				{
					setSessionExpiredHandler(null);
				};
	}, [user]);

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

	// Verification 2FA code
	const verifyTwoFactor = async (
		credentials: VerifyLogin2faCredentials
	): Promise<VerifyLogin2faResponse> => {
		const result = await loginWithTwoFactorService(credentials);

		const currentUser = await getMe();

		setUser(currentUser);

		return result;
	};
	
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
				verifyTwoFactor,
                logout,
            }}
		>
            {children}
        </AuthContext.Provider>
    );
}