/*
 * The one way to the Laravel API. VITE_API_URL is its address when it runs on another host; without it the requests go
 * to the same host (Vite passes them on in development). VITE_DEMO=true builds the public demo: guests instead of
 * accounts, and no invented team, reviews, numbers or contact details.
 */
export const DEMO = import.meta.env.VITE_DEMO === "true";

const HOST = import.meta.env.VITE_API_URL ?? "";

export async function api(path, { token, body } = {}) {
  let response;
  try {
    response = await fetch(`${HOST}/api${path}`, {
      method: body ? "POST" : "GET",
      headers: {
        Accept: "application/json",
        ...(body && { "Content-Type": "application/json" }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new ApiError("The server does not answer. Try again in a moment.");
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(data.message === "Too Many Attempts." ? "Too many requests. Wait a minute and try again." : data.message, data.errors, response.status);
  }
  return data;
}

export class ApiError extends Error {
  constructor(message, fields = {}, status = 0) {
    super(message || "Something went wrong. Try again.");
    this.fields = fields;
    this.status = status;
  }
}
