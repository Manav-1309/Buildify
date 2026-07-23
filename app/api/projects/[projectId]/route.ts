import { auth } from '@clerk/nextjs/server';
import { NextRequest } from 'next/server';
import { db } from '@/config/db';
import { projectTable, frameTable } from '@/config/schema';
import { eq } from 'drizzle-orm';

async function getOwnedProject(userId: string, projectId: string) {
  const [project] = await db
    .select()
    .from(projectTable)
    .where(eq(projectTable.projectId, projectId))
    .limit(1);
  return project?.createdBy === userId ? project : null;
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  const { userId } = await auth();
  if (!userId) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const { projectId } = await params;
  const { name } = await request.json();

  const project = await getOwnedProject(userId, projectId);
  if (!project) return Response.json({ error: 'Forbidden' }, { status: 403 });

  const [updated] = await db
    .update(projectTable)
    .set({ name })
    .where(eq(projectTable.projectId, projectId))
    .returning();

  return Response.json({ project: updated });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  const { userId } = await auth();
  if (!userId) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const { projectId } = await params;

  const project = await getOwnedProject(userId, projectId);
  if (!project) return Response.json({ error: 'Forbidden' }, { status: 403 });

  // Delete frame first (in case FK constraint isn't set up yet), then project
  await db.delete(frameTable).where(eq(frameTable.projectId, projectId));
  await db.delete(projectTable).where(eq(projectTable.projectId, projectId));

  return Response.json({ ok: true });
}
