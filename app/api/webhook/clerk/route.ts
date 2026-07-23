import { headers } from 'next/headers';
import { Webhook } from 'svix';
import { db } from '@/config/db';
import { usersTable } from '@/config/schema';
import { eq } from 'drizzle-orm';

// Verify the webhook is genuinely from Clerk using the signing secret.
// Set CLERK_WEBHOOK_SECRET in your .env from Clerk Dashboard → Webhooks → your endpoint.
async function verifyWebhook(req: Request) {
  const webhookSecret = process.env.CLERK_WEBHOOK_SECRET;
  if (!webhookSecret) throw new Error('CLERK_WEBHOOK_SECRET not set');

  const headerList = await headers();
  const svix_id = headerList.get('svix-id');
  const svix_timestamp = headerList.get('svix-timestamp');
  const svix_signature = headerList.get('svix-signature');

  if (!svix_id || !svix_timestamp || !svix_signature) {
    throw new Error('Missing svix headers');
  }

  const body = await req.text();
  const wh = new Webhook(webhookSecret);
  return wh.verify(body, {
    'svix-id': svix_id,
    'svix-timestamp': svix_timestamp,
    'svix-signature': svix_signature,
  }) as { type: string; data: Record<string, unknown> };
}

export async function POST(req: Request) {
  try {
    const event = await verifyWebhook(req);
    const { type, data } = event;

    // ── User created ──────────────────────────────────────────────────────────
    if (type === 'user.created') {
      const emailObj = (data.email_addresses as Array<{ email_address: string; id: string }>)?.[0];
      const email = emailObj?.email_address ?? '';
      const firstName = (data.first_name as string) ?? '';
      const lastName = (data.last_name as string) ?? '';
      const name = [firstName, lastName].filter(Boolean).join(' ') || email;

      await db.insert(usersTable).values({
        clerkUserId: data.id as string,
        email,
        name,
        plan: 'free',
      }).onConflictDoNothing();
    }

    // ── User updated (name/email change) ─────────────────────────────────────
    if (type === 'user.updated') {
      const emailObj = (data.email_addresses as Array<{ email_address: string }>)?.[0];
      const email = emailObj?.email_address ?? '';
      const firstName = (data.first_name as string) ?? '';
      const lastName = (data.last_name as string) ?? '';
      const name = [firstName, lastName].filter(Boolean).join(' ') || email;

      await db
        .update(usersTable)
        .set({ email, name, updatedAt: new Date() })
        .where(eq(usersTable.clerkUserId, data.id as string));
    }

    // ── User deleted ──────────────────────────────────────────────────────────
    if (type === 'user.deleted') {
      await db
        .delete(usersTable)
        .where(eq(usersTable.clerkUserId, data.id as string));
      // Note: projects/frames are NOT deleted here intentionally —
      // you may want to keep them for a grace period or data recovery.
      // Add cascade deletes here if you want full cleanup on user deletion.
    }

    // ── Subscription created / updated ───────────────────────────────────────
    // Clerk sends these when a user subscribes or changes plan via Clerk Billing.
    if (type === 'subscription.created' || type === 'subscription.updated') {
      const userId = (data.user_id ?? data.subscriber_id) as string;
      const planData = data.plan as Record<string, unknown> | undefined;
      const planSlug = (data.plan_slug ?? planData?.slug ?? 'free') as string;
      const plan = planSlug === 'pro' ? 'pro' : 'free';

      await db
        .update(usersTable)
        .set({ plan, updatedAt: new Date() })
        .where(eq(usersTable.clerkUserId, userId));
    }

    // ── Subscription deleted / cancelled ─────────────────────────────────────
    if (type === 'subscription.deleted') {
      const userId = (data.user_id ?? data.subscriber_id) as string;
      await db
        .update(usersTable)
        .set({ plan: 'free', updatedAt: new Date() })
        .where(eq(usersTable.clerkUserId, userId));
    }

    return Response.json({ received: true });
  } catch (err) {
    console.error('[clerk-webhook]', err);
    return Response.json({ error: 'Webhook error' }, { status: 400 });
  }
}
