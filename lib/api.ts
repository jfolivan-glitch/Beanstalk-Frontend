
import { CONFIG } from "./config";
import { clearTokens, getAccessToken } from "./auth";

interface ApiOptions extends RequestInit {
  requiresAuth?: boolean;
}

function getErrorMessage(data: unknown, fallback: string): string {
  if (data && typeof data === "object" && "message" in data) {
    const message = (data as { message?: unknown }).message;

    if (Array.isArray(message)) {
      return message.map(String).join(", ");
    }

    if (typeof message === "string" && message.trim()) {
      return message;
    }
  }

  return fallback;
}

export async function apiClient<T>(
  endpoint: string,
  options: ApiOptions = {}
): Promise<T> {
  const {
    requiresAuth = false,
    headers,
    ...requestOptions
  } = options;

  const token = getAccessToken();

  if (requiresAuth && !token) {
    if (typeof window !== "undefined") {
      window.location.replace(CONFIG.ROUTES.LOGIN);
    }

    throw new Error("Please log in to continue.");
  }

  const requestHeaders = new Headers(headers);

  const hasBody =
    requestOptions.body !== undefined &&
    requestOptions.body !== null;

  const isFormData =
    typeof FormData !== "undefined" &&
    requestOptions.body instanceof FormData;

  if (hasBody && !isFormData && !requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/json");
  }

  if (requiresAuth && token) {
    requestHeaders.set("Authorization", `Bearer ${token}`);
  }

  const baseURL = CONFIG.API_BASE_URL.replace(/\/+$/, "");
  const cleanEndpoint = endpoint.startsWith("/")
    ? endpoint
    : `/${endpoint}`;

  let response: Response;

  try {
    response = await fetch(`${baseURL}${cleanEndpoint}`, {
      ...requestOptions,
      headers: requestHeaders,
      cache: "no-store",
    });
  } catch (error) {
    console.error("API CONNECTION ERROR:", error);

    throw new Error(
      "Cannot connect to BEANSTALK server. Check your backend URL and internet connection."
    );
  }

  const responseText = await response.text();

  let data: unknown = null;

  if (responseText) {
    try {
      data = JSON.parse(responseText);
    } catch {
      data = { message: responseText };
    }
  }

  if (response.status === 401 && requiresAuth) {
    clearTokens();

    if (typeof window !== "undefined") {
      window.location.replace(CONFIG.ROUTES.LOGIN);
    }

    throw new Error("Your session has expired. Please log in again.");
  }

  if (!response.ok) {
    const errorMessage = getErrorMessage(
      data,
      response.statusText || "Unknown server error"
    );

    console.error("API REQUEST FAILED:", {
      endpoint: cleanEndpoint,
      fullURL: `${baseURL}${cleanEndpoint}`,
      method: requestOptions.method || "GET",
      status: response.status,
      statusText: response.statusText,
      response: data,
    });

    throw new Error(
      `API Error ${response.status}: ${errorMessage}`
    );
  }

  return data as T;
}
