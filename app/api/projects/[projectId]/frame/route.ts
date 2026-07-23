import { auth } from '@clerk/nextjs/server';
import { NextRequest } from 'next/server';
import { db } from '@/config/db';
import { frameTable, projectTable } from '@/config/schema';
import { eq } from 'drizzle-orm';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  const { userId } = await auth();
  if (!userId) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const { projectId } = await params;

  const [frame] = await db
    .select()
    .from(frameTable)
    .where(eq(frameTable.projectId, projectId))
    .limit(1);

  return Response.json({ frame: frame ?? null });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  const { userId } = await auth();
  if (!userId) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const { projectId } = await params;
  const { html } = await request.json();

  // Verify ownership
  const [project] = await db
    .select()
    .from(projectTable)
    .where(eq(projectTable.projectId, projectId))
    .limit(1);

  if (!project || project.createdBy !== userId) {
    return Response.json({ error: 'Forbidden' }, { status: 403 });
  }

  const [existing] = await db
    .select()
    .from(frameTable)
    .where(eq(frameTable.projectId, projectId))
    .limit(1);

  if (existing) {
    await db
      .update(frameTable)
      .set({ designCode: html })
      .where(eq(frameTable.projectId, projectId));
  } else {
    const { randomUUID } = await import('crypto');
    await db.insert(frameTable).values({
      frameId: randomUUID(),
      projectId,
      designCode: html,
    });
  }

  return Response.json({ ok: true });
}
