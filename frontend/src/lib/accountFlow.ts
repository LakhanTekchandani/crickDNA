export async function accountRequest<T>(path: string, method = "GET", data?: object, headers?: HeadersInit): Promise<T> {
  const requestHeaders = new Headers(headers);
  if (data) requestHeaders.set("Content-Type", "application/json");
  const response = await fetch("/api/" + path, {
    method, headers: requestHeaders, cache: "no-store", signal: AbortSignal.timeout(15000),
    ...(data ? { body: JSON.stringify(data) } : {}),
  });
  const body = response.status === 204 ? {} : await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(body.error || "Please try again."), { fields: body.errors, status: response.status });
  return body;
}
