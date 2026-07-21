export const AUTH_COOKIE = "bc_auth";

/** SHA-256 hex of the PIN — works in both Edge (middleware) and Node runtimes. */
export async function pinHash(pin: string): Promise<string> {
  const data = new TextEncoder().encode(`tanita-tracker::${pin}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
