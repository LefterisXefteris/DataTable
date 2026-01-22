// src/app/api/teams/members/route.ts
// API routes for team member management (invite, list, remove)

import { auth, clerkClient } from '@clerk/nextjs/server';
import { and, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { db } from '@/libs/DB';
import { teamMembers, teams } from '@/models/Schema';

/**
 * GET /api/teams/members - List all team members
 */
export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Find user's team (as owner or member)
    const membership = await db
      .select()
      .from(teamMembers)
      .where(eq(teamMembers.userId, userId))
      .limit(1);

    if (!membership[0]) {
      return NextResponse.json({ error: 'You are not part of any team' }, { status: 404 });
    }

    // Get all team members
    const members = await db
      .select()
      .from(teamMembers)
      .where(eq(teamMembers.teamId, membership[0].teamId));

    // Enrich with user info from Clerk
    const client = await clerkClient();
    const enrichedMembers = await Promise.all(
      members.map(async (member) => {
        try {
          const user = await client.users.getUser(member.userId);
          return {
            ...member,
            email: user.emailAddresses[0]?.emailAddress || '',
            firstName: user.firstName,
            lastName: user.lastName,
            imageUrl: user.imageUrl,
          };
        } catch {
          return {
            ...member,
            email: 'Unknown',
            firstName: 'Unknown',
            lastName: 'User',
            imageUrl: null,
          };
        }
      }),
    );

    return NextResponse.json({ members: enrichedMembers });
  } catch (error) {
    console.error('Error fetching team members:', error);
    return NextResponse.json({ error: 'Failed to fetch team members' }, { status: 500 });
  }
}

/**
 * POST /api/teams/members - Invite a new team member by email
 */
export async function POST(request: Request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if user owns a team
    const team = await db
      .select()
      .from(teams)
      .where(eq(teams.ownerId, userId))
      .limit(1);

    if (!team[0]) {
      return NextResponse.json({ error: 'Only team owners can invite members' }, { status: 403 });
    }

    // Get current member count
    const currentMembers = await db
      .select()
      .from(teamMembers)
      .where(eq(teamMembers.teamId, team[0].id));

    if (currentMembers.length >= team[0].maxMembers) {
      return NextResponse.json({
        error: `Team is full (max ${team[0].maxMembers} members)`,
      }, { status: 400 });
    }

    const body = await request.json();
    const { email } = body;

    if (!email || typeof email !== 'string') {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    // Find user by email in Clerk
    const client = await clerkClient();
    const users = await client.users.getUserList({
      emailAddress: [email],
    });

    if (users.data.length === 0) {
      return NextResponse.json({
        error: 'No user found with this email. They must sign up first.',
      }, { status: 404 });
    }

    const invitedUserId = users.data[0]!.id;

    // Check if user is already a member
    const existingMember = await db
      .select()
      .from(teamMembers)
      .where(and(
        eq(teamMembers.teamId, team[0].id),
        eq(teamMembers.userId, invitedUserId),
      ))
      .limit(1);

    if (existingMember[0]) {
      return NextResponse.json({ error: 'User is already a team member' }, { status: 400 });
    }

    // Check if user is already in another team
    const otherTeamMembership = await db
      .select()
      .from(teamMembers)
      .where(eq(teamMembers.userId, invitedUserId))
      .limit(1);

    if (otherTeamMembership[0]) {
      return NextResponse.json({ error: 'User is already in another team' }, { status: 400 });
    }

    // Add member to team
    const newMember = await db
      .insert(teamMembers)
      .values({
        teamId: team[0].id,
        userId: invitedUserId,
        role: 'member',
      })
      .returning();

    return NextResponse.json({
      success: true,
      member: {
        ...newMember[0],
        email,
        firstName: users.data[0]!.firstName,
        lastName: users.data[0]!.lastName,
        imageUrl: users.data[0]!.imageUrl,
      },
    });
  } catch (error) {
    console.error('Error inviting team member:', error);
    return NextResponse.json({ error: 'Failed to invite team member' }, { status: 500 });
  }
}

/**
 * DELETE /api/teams/members - Remove a team member
 */
export async function DELETE(request: Request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const memberId = searchParams.get('memberId');

    if (!memberId) {
      return NextResponse.json({ error: 'Member ID is required' }, { status: 400 });
    }

    // Check if user owns a team
    const team = await db
      .select()
      .from(teams)
      .where(eq(teams.ownerId, userId))
      .limit(1);

    if (!team[0]) {
      return NextResponse.json({ error: 'Only team owners can remove members' }, { status: 403 });
    }

    // Find the member
    const member = await db
      .select()
      .from(teamMembers)
      .where(and(
        eq(teamMembers.id, Number(memberId)),
        eq(teamMembers.teamId, team[0].id),
      ))
      .limit(1);

    if (!member[0]) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 });
    }

    // Cannot remove the owner
    if (member[0].role === 'owner') {
      return NextResponse.json({ error: 'Cannot remove the team owner' }, { status: 400 });
    }

    // Remove the member
    await db
      .delete(teamMembers)
      .where(eq(teamMembers.id, Number(memberId)));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error removing team member:', error);
    return NextResponse.json({ error: 'Failed to remove team member' }, { status: 500 });
  }
}
