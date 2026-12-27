// @ts-expect-error ComfyUI provides this host module at runtime.
import { api } from "../../../scripts/api.js";

const DEFAULT_REQUEST_FAILED = "Request failed";

export function easyuseAnimaEncodeRFC3986URIComponent(value) {
  return encodeURIComponent(value).replace(/[!'()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
}

export function easyuseAnimaJsonHeaders(headers = {}) {
  return { "Content-Type": "application/json", ...headers };
}

export async function easyuseAnimaReadJsonResponse(response, fallback = null) {
  try {
    return await response.json();
  } catch {
    return fallback;
  }
}

export async function easyuseAnimaReadTextResponse(response, fallback = "") {
  try {
    return await response.text();
  } catch {
    return fallback;
  }
}

function easyuseAnimaApiError(response, data, errorMessage) {
  const message = data?.message
    || response.statusText
    || (response.status ? `HTTP ${response.status}` : errorMessage)
    || DEFAULT_REQUEST_FAILED;
  const error = /** @type {Error & {status: number, code?: string, details?: any, requestId?: string}} */ (
    new Error(message)
  );
  error.status = Number(response?.status) || 0;
  if (typeof data?.code === "string" && data.code) {
    error.code = data.code;
  }
  if (data?.details !== undefined) {
    error.details = data.details;
  }
  const requestId = (typeof data?.request_id === "string" && data.request_id)
    || response?.headers?.get?.("X-Request-ID")
    || "";
  if (requestId) {
    error.requestId = requestId;
  }
  return error;
}

export async function easyuseAnimaFetchJson(url, options = {}) {
  const {
    fallbackJson = null,
    errorMessage = DEFAULT_REQUEST_FAILED,
    ...fetchOptions
  } = options;
  const response = await api.fetchApi(url, fetchOptions);
  const data = await easyuseAnimaReadJsonResponse(response, fallbackJson);
  if (!response.ok) {
    throw easyuseAnimaApiError(response, data, errorMessage);
  }
  return data;
}

export async function easyuseAnimaFetchText(url, options = {}) {
  const {
    fetcher = fetch,
    fallbackText = "",
    errorMessage = DEFAULT_REQUEST_FAILED,
    ...fetchOptions
  } = options;
  const response = await fetcher(url, fetchOptions);
  const text = await easyuseAnimaReadTextResponse(response, fallbackText);
  if (!response.ok) {
    throw new Error(response.statusText || (response.status ? `HTTP ${response.status}` : errorMessage) || DEFAULT_REQUEST_FAILED);
  }
  return text;
}

async function readSettings() {
  const response = await api.fetchApi("/easyuse_anima/settings");
  return response.ok ? easyuseAnimaReadJsonResponse(response) : null;
}

let pendingSettings = null;

export async function easyuseAnimaGetSettings({ fallback = {} } = {}) {
  // Share only overlapping reads. The settings UI mutates its own copy.
  pendingSettings ??= readSettings().finally(() => { pendingSettings = null; });
  const settings = await pendingSettings;
  return settings == null ? fallback : structuredClone(settings);
}

export async function easyuseAnimaPostJson(url, body, options = {}) {
  const { headers, ...fetchOptions } = options;
  return easyuseAnimaFetchJson(url, {
    method: "POST",
    headers: easyuseAnimaJsonHeaders(headers),
    body: JSON.stringify(body ?? {}),
    ...fetchOptions,
  });
}

export async function easyuseAnimaClassifyPrompt(text, options = {}) {
  const { limit: requestedLimit, ...requestOptions } = options;
  const limit = Number.isFinite(Number(requestedLimit)) ? Number(requestedLimit) : 240;
  const data = await easyuseAnimaPostJson("/easyuse_anima/classify_prompt", { text, limit }, requestOptions);
  return Array.isArray(data?.tokens) ? data.tokens : [];
}
