import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';

import { executeAgent } from '@/lib/agents/runtime';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ agentId: string }> },
) {
  const { userId } = await auth();
  if (!userId) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  const { agentId } = await params;
  const input = await request.json();

  try {
    const runId = await executeAgent(agentId, input, 'manual');
    return NextResponse.json({ runId });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Execution failed' },
      { status: 500 },
    );
  }
}
