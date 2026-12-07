"use client";
import { createClient } from "@aws-amplifygen3/backend-client-js";

let client: ReturnType<typeof createClient> | undefined;

// One browser client: sign-in plus data. After sign-in every query carries the user's JWT,
// so the row-level security policies in migrations/ decide what each user can read and write.
export function backend() {
  if (!client) {
    client = createClient(process.env.AMPLIFY_BACKEND_URL!, process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY!);
  }
  return client;
}

export function friendlyError(err: { code?: string; message?: string } | null | undefined): string {
  if (!err) return "";
  switch (err.code) {
    case "INVALID_EMAIL_OR_PASSWORD":
      return "That email and password don't match.";
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return "An account with that email already exists. Try signing in.";
    case "PASSWORD_TOO_SHORT":
      return "Passwords need at least 8 characters.";
    case "23505":
      return "That name is already taken.";
    case "WRITE_CONFLICT":
      return "That change was refused (it may conflict with existing data, or you may not have permission).";
  }
  return err.message ?? "Something went wrong.";
}
