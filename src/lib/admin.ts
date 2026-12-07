import "server-only";
import { createClient } from "@aws-amplifygen3/backend-client-js";
import { fromNodeProviderChain } from "@aws-sdk/credential-providers";

// service_role client (SigV4-signed, bypasses RLS). Server-only: used by the daily maintenance job.
export function adminDb() {
  return createClient(process.env.AMPLIFY_BACKEND_URL!, { awsCredentialsProvider: fromNodeProviderChain() });
}
