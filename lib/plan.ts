import { auth } from '@clerk/nextjs/server';

/**
 * Returns true if the current user has an active Pro subscription via Clerk Billing.
 * Clerk stores plan info in the session token so this is zero-latency (no DB hit).
 */
export async function userHasProPlan(): Promise<boolean> {
  const { has } = await auth();
  // 'has' checks Clerk features/permissions — the feature slug matches what
  // you create in Clerk Dashboard > Billing > Plans > Pro > Features
  return has({ plan: 'pro' });
}
