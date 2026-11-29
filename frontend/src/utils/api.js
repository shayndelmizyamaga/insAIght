function readCookie(name) {
  return document.cookie.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${name}=`))?.slice(name.length + 1);
}

export async function apiFetch(url, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  const headers = new Headers(options.headers || {});
  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    let csrfToken = readCookie("XSRF-TOKEN");
    if (!csrfToken) {
      const response = await fetch("/api/auth/csrf", { credentials: "include" });
      if (!response.ok) {
        throw new Error(`Unable to initialize CSRF protection (HTTP ${response.status}).`);
      }
      csrfToken = readCookie("XSRF-TOKEN") || (await response.json()).token;
    }
    if (!csrfToken) throw new Error("Unable to initialize CSRF protection: token was not returned.");
    headers.set("X-XSRF-TOKEN", decodeURIComponent(csrfToken));
  }
  const response = await fetch(url, { ...options, method, headers, credentials: "include" });
  // Auth endpoints use 401 for expected states too (for example, an anonymous
  // startup session check or invalid credentials). Only protected API failures
  // should be treated as an expired authenticated session.
  if (response.status === 401 && !url.startsWith("/api/auth/")) {
    window.dispatchEvent(new CustomEvent("insaight:session-expired"));
  }
  return response;
}
