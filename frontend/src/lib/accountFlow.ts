import { getProgramPreview } from "./training";

const destinationKey = "crickdna-account-destination";

export function accountDestination() {
  const query = new URLSearchParams(window.location.search);
  const program = getProgramPreview(query.get("program"));
  if (program) return `/training/${program.slug}`;
  const from = query.get("from");
  return from === "assessment-result" ? "/assessment/result" : from === "assessment" ? "/assessment" : from === "training" ? "/training#training-access" : "/dashboard";
}

export function rememberDestination() {
  const next = accountDestination();
  try { sessionStorage.setItem(destinationKey, next); } catch {}
  return next;
}

export function rememberAssessmentProgram(slug: unknown) {
  const program = getProgramPreview(slug);
  if (!program) return;
  try {
    const current = sessionStorage.getItem(destinationKey);
    if (!current || current === "/assessment" || current === "/dashboard") {
      sessionStorage.setItem(destinationKey, `/training/${program.slug}`);
    }
  } catch {}
}

export function takeDestination() {
  try {
    const next = sessionStorage.getItem(destinationKey);
    sessionStorage.removeItem(destinationKey);
    if (next === "/assessment" || next === "/assessment/result" || next === "/training#training-access" ||
        (next?.startsWith("/training/") && getProgramPreview(next.slice("/training/".length)))) return next;
  } catch {}
  return "/dashboard";
}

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
