import "server-only";
import { createClient } from "@aws-amplifygen3/backend-client-js";

// Server components read public data as `anon` through the Data API, so RLS decides what they see.
// Per-user state (votes, RSVPs, manager controls) is loaded in the browser with the user's session.
export function db() {
  return createClient(process.env.AMPLIFY_BACKEND_URL!, process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY!, {
    auth: { authMode: "token", sessionStore: "memory" },
  });
}

export function must<T>(res: { data: T | null; error: { message: string } | null }, what: string): T {
  if (res.error) throw new Error(`${what}: ${res.error.message}`);
  return res.data as T;
}
