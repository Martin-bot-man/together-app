export type Member = {
  email: string;
  first_name: string;
  last_name: string;
  bio: string;
  avatar: string;
  is_email_verified: boolean;
};

type Action = "me" | "login" | "register" | "logout" | "forgot-password"
  | "reset-password" | "verify-email" | "resend-verification";

export class SessionExpired extends Error {}

function member(value: unknown): Member {
  const data = value as Member;
  if (!data || typeof data.email !== "string" || typeof data.avatar !== "string" || typeof data.bio !== "string" ||
      typeof data.first_name !== "string" || typeof data.last_name !== "string" ||
      typeof data.is_email_verified !== "boolean")
    throw new Error("Unexpected account response. Try again.");
  return data;
}

async function request(action: Action | "csrf", init: RequestInit) {
  const response = await fetch("/api/v1/auth/" + action, {
    ...init, credentials: "same-origin", cache: "no-store", redirect: "error",
    signal: AbortSignal.any([AbortSignal.timeout(15000), ...(init.signal ? [init.signal] : [])]),
  });
  if (response.status === 429) throw new Error("Too many attempts. Please try again later.");
  if ((response.status === 401 || response.status === 403) && action === "me" && !init.method && response.headers.get("content-type")?.includes("application/json")) return null;
  if (response.status === 403) throw new SessionExpired("Refresh your session and sign in again.");
  if (response.status === 401) throw new Error("Sign-in failed. Check the email and password you used to create your account. Registering again won’t change your password.");
  if (response.status === 204 && action === "logout") return null;
  if (!response.headers.get("content-type")?.includes("application/json") || response.status >= 500)
    throw new Error("Account service unavailable. Please try again.");
  const data = await response.json();
  if (!response.ok) {
    if (action === "verify-email") throw new Error("This link is invalid or expired. Check the account or request a new link.");
    if (action === "reset-password" && data.detail) throw new Error("This link is invalid or expired. Request a new link.");
    if (data.email) throw new Error("Enter a valid email address, including the domain.");
    if (data.first_name) throw new Error("Enter your first name.");
    if (data.last_name) throw new Error("Enter your last name.");
    if (data.avatar) throw new Error("Photo could not be saved. Choose another image.");
    if (data.bio) throw new Error("Keep your bio under 501 characters.");
    const problem = data.password?.[0] || data.new_password?.[0] || data.confirm_password?.[0];
    if (typeof problem === "string") throw new Error(problem);
    if (action === "register") {
      throw new Error("We couldn’t create this account. If you’ve used this email before, sign in or reset your password.");
    }
    throw new Error("Couldn’t save your changes. Review the form and try again.");
  }
  if (!data || typeof data !== "object") throw new Error("Unexpected response. Please try again.");
  return data;
}

export async function currentMember(signal: AbortSignal) {
  const data = await request("me", { signal });
  return data === null ? null : member(data);
}

export async function submitAccount(action: Action, fields: Record<string, string>) {
  // Login rotates the CSRF cookie. Request a fresh mask for every mutation.
  const { csrfToken } = await request("csrf", {});
  if (typeof csrfToken !== "string" || !csrfToken) throw new Error("Refresh and try again.");
  const data = await request(action, {
    method: action === "me" ? "PATCH" : "POST",
    headers: { "Content-Type": "application/json", "X-CSRFToken": csrfToken },
    body: JSON.stringify(fields),
  });
  if (action === "me") return member(data);
  if (action === "login" || action === "verify-email") return member(data.user);
  return null;
}
