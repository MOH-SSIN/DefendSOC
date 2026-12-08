
export class ApiError extends Error
{
    public readonly code?: string;
    public readonly status?: number;

    constructor(
        message: string,
        code?: string,
        status?: number,
    ) {
        super(message);

        this.name = "ApiError";
        this.code = code;
        this.status = status;
    }
}

export const SESSION_EXPIRED_MESSAGE = "Your session has expired. Please log in again.";

let onSessionExpired: (() => void) | null = null;

export function setSessionExpiredHandler(handler: (() => void) | null)
{
    onSessionExpired = handler;
}

export const WORKSPACE_ACCESS_REVOKED = "WORKSPACE_ACCESS_REVOKED";

let onWorkspaceAccessRevoked: (() => void) | null = null;

export function setWorkspaceAccessRevokedHandler(handler: (() => void) | null)
{
    onWorkspaceAccessRevoked = handler;
}

export async function apiFetch<T>(
	url: string,
	options: RequestInit = {}
): Promise<T>
{
	const headers = new Headers(options.headers);

	if (
		options.body &&
		!(options.body instanceof FormData) &&
		!headers.has("Content-Type")
	) {
		headers.set("Content-Type", "application/json");
	}

	const response = await fetch(url, {
		...options,
		headers,
		credentials: "include",
	});

    if (!response.ok)
    {
        const raw = await response.json().catch(() => null);
        const errorData = raw?.detail && typeof raw.detail === "object" ? raw.detail : raw;
        const message = errorData?.message;

        // expired session, but not /login 2fa/login 
        const isSessionError =
            response.status === 401 &&
            !url.includes("/auth/login") &&
            !url.includes("/auth/2fa/login");

        if (isSessionError)
            onSessionExpired?.();

        if (errorData?.code === WORKSPACE_ACCESS_REVOKED && onWorkspaceAccessRevoked)
        {
            onWorkspaceAccessRevoked();
            return new Promise<T>(() => {});
        }

        throw new ApiError(
            isSessionError
                ? SESSION_EXPIRED_MESSAGE
                : Array.isArray(message)
                ? message.join(", ")
                : typeof message === "string"
                    ? message
                    : `Request failed: ${response.status}`,
            errorData?.code,
            response.status,
        );
    }

	if (response.status === 204)
	{
		return undefined as T;
	}

	return response.json() as Promise<T>;
}
