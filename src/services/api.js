import { staticMode } from "../config";
export async function api(path, options = {}) {
  if (staticMode)
    throw new Error(
      "Player accounts require the full server. Guest play is available on GitHub Pages.",
    );
  let response;
  try {
    response = await fetch("/api" + path, {
      credentials: "same-origin",
      ...options,
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new Error(
      "Could not reach the TOONIVERSE service. Guest play is still available.",
    );
  }
  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error(
      "The account service is unavailable. Guest play is still available.",
    );
  }
  if (!response.ok) {
    const error = new Error(
      typeof data.detail === "string"
        ? data.detail
        : "Check your input and try again.",
    );
    error.status = response.status;
    throw error;
  }
  return data;
}
export function post(path, body) {
  return api(path, {
    method: "POST",
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}
export function put(path, body) {
  return api(path, { method: "PUT", body: JSON.stringify(body) });
}
