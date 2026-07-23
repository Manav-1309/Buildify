import { auth } from '@clerk/nextjs/server';
import { db } from '@/config/db';
import { usersTable } from '@/config/schema';
import { eq } from 'drizzle-orm';

export async function GET() {
  const { userId, has } = await auth();
  if (!userId) return Response.json({ plan: 'free' });

  // Check DB first (synced via webhook — source of truth for stored plan)
  const [user] = await db
    .select({ plan: usersTable.plan })
    .from(usersTable)
    .where(eq(usersTable.clerkUserId, userId))
    .limit(1);

  if (user) {
    return Response.json({ plan: user.plan });
  }

  // Fallback to live Clerk session check (handles users who signed up before
  // the webhook was configured, or webhook delivery failures)
  const isPro = has({ plan: 'pro' });
  return Response.json({ plan: isPro ? 'pro' : 'free' });
}
