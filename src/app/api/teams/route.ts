// src/app/api/teams/route.ts
// API routes for team management (create team, get user's team)

import { auth } from '@clerk/nextjs/server';
import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { db } from '@/libs/DB';
import { subscriptions, teamMembers, teams } from '@/models/Schema';

/**
 * GET /api/teams - Get the current user's team
 */
export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if user has Teams subscription
    const subscription = await db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.userId, userId))
      .limit(1);

    if (!subscription[0] || subscription[0].plan !== 'TEAMS') {
      return NextResponse.json({ error: 'Teams subscription required' }, { status: 403 });
    }

    // Check if user owns a team
    const ownedTeam = await db
      .select()
      .from(teams)
      .where(eq(teams.ownerId, userId))
      .limit(1);

    if (ownedTeam[0]) {
      // Get team members
      const members = await db
        .select()
        .from(teamMembers)
        .where(eq(teamMembers.teamId, ownedTeam[0].id));

      return NextResponse.json({
        team: ownedTeam[0],
        members,
        isOwner: true,
      });
    }

    // Check if user is a member of a team
    const membership = await db
      .select()
      .from(teamMembers)
      .where(eq(teamMembers.userId, userId))
      .limit(1);

    if (membership[0]) {
      const team = await db
        .select()
        .from(teams)
        .where(eq(teams.id, membership[0].teamId))
        .limit(1);

      const members = await db
        .select()
        .from(teamMembers)
        .where(eq(teamMembers.teamId, membership[0].teamId));

      return NextResponse.json({
        team: team[0],
        members,
        isOwner: false,
        role: membership[0].role,
      });
    }

    // User has no team
    return NextResponse.json({ team: null });
  } catch (error) {
    console.error('Error fetching team:', error);
    return NextResponse.json({ error: 'Failed to fetch team' }, { status: 500 });
  }
}

/**
 * POST /api/teams - Create a new team
 */
export async function POST(request: Request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if user has Teams subscription
    const subscription = await db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.userId, userId))
      .limit(1);

    if (!subscription[0] || subscription[0].plan !== 'TEAMS') {
      return NextResponse.json({ error: 'Teams subscription required' }, { status: 403 });
    }

    // Check if user already owns a team
    const existingTeam = await db
      .select()
      .from(teams)
      .where(eq(teams.ownerId, userId))
      .limit(1);

    if (existingTeam[0]) {
      return NextResponse.json({ error: 'You already own a team' }, { status: 400 });
    }

    const body = await request.json();
    const { name } = body;

    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      return NextResponse.json({ error: 'Team name must be at least 2 characters' }, { status: 400 });
    }

    // Create the team
    const newTeam = await db
      .insert(teams)
      .values({
        name: name.trim(),
        ownerId: userId,
        maxMembers: 5, // Teams plan allows 5 members
      })
      .returning();

    // Add owner as a team member with 'owner' role
    await db.insert(teamMembers).values({
      teamId: newTeam[0]!.id,
      userId,
      role: 'owner',
    });

    return NextResponse.json({
      success: true,
      team: newTeam[0],
    });
  } catch (error) {
    console.error('Error creating team:', error);
    return NextResponse.json({ error: 'Failed to create team' }, { status: 500 });
  }
}
