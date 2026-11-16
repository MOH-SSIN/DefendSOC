export async function apiFetch<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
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

	if (!response.ok) {
		const errorData = await response.json().catch(() => null);

		const message = errorData?.message;

		if (Array.isArray(message)) {
			throw new Error(message.join(', '));
		}

		throw new Error(
			typeof message === 'string'
				? message
				: `Request failed: ${response.status}`
		);
	}

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}
