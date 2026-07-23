import { auth } from '@clerk/nextjs/server';
import { NextRequest } from 'next/server';
import { db } from '@/config/db';
import { projectTable, frameTable, usersTable } from '@/config/schema';
import { eq, desc, sql } from 'drizzle-orm';
import { randomUUID } from 'crypto';

const FREE_LIMIT = 5;

async function isPro(userId: string): Promise<boolean> {
  const [user] = await db
    .select({ plan: usersTable.plan })
    .from(usersTable)
    .where(eq(usersTable.clerkUserId, userId))
    .limit(1);

  if (user) return user.plan === 'pro';

  const { has } = await auth();
  return has({ plan: 'pro' });
}

export async function GET() {
  const { userId } = await auth();
  if (!userId) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const [projects, userRow] = await Promise.all([
    db.select().from(projectTable).where(eq(projectTable.createdBy, userId)).orderBy(desc(projectTable.createdOn)),
    db.select({ projectsCreated: usersTable.projectsCreated }).from(usersTable).where(eq(usersTable.clerkUserId, userId)).limit(1),
  ]);

  return Response.json({
    projects,
    projectsCreated: userRow[0]?.projectsCreated ?? 0,
  });
}

export async function POST(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const { name } = await request.json();
  const pro = await isPro(userId);

  if (!pro) {
    const [user] = await db
      .select({ projectsCreated: usersTable.projectsCreated })
      .from(usersTable)
      .where(eq(usersTable.clerkUserId, userId))
      .limit(1);

    if ((user?.projectsCreated ?? 0) >= FREE_LIMIT) {
      return Response.json(
        { error: `Free plan limit reached. You can only create ${FREE_LIMIT} projects total. Upgrade to Pro for unlimited projects.` },
        { status: 403 }
      );
    }
  }

  const projectId = randomUUID();
  const frameId = randomUUID();

  const [project] = await db
    .insert(projectTable)
    .values({ projectId, name: name || 'Untitled Project', createdBy: userId })
    .returning();

  await db.insert(frameTable).values({ frameId, projectId, designCode: null });

  if (!pro) {
    await db
      .update(usersTable)
      .set({ projectsCreated: sql`${usersTable.projectsCreated} + 1` })
      .where(eq(usersTable.clerkUserId, userId));
  }

  return Response.json({ project, frameId });
}
