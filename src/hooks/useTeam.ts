// src/hooks/useTeam.ts
// Hook for fetching and managing team data

'use client';

import { useCallback, useEffect, useState } from 'react';

export type TeamMember = {
  id: number;
  teamId: number;
  userId: string;
  role: 'owner' | 'admin' | 'member';
  joinedAt: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  imageUrl: string | null;
};

export type Team = {
  id: number;
  name: string;
  ownerId: string;
  maxMembers: number;
  createdAt: string;
  updatedAt: string;
};

export type TeamData = {
  team: Team | null;
  members: TeamMember[];
  isOwner: boolean;
  role?: string;
};

export function useTeam() {
  const [teamData, setTeamData] = useState<TeamData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTeam = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await fetch('/api/teams');
      const data = await response.json();

      if (!response.ok) {
        if (response.status === 403) {
          // No Teams subscription - not an error, just no team access
          setTeamData({ team: null, members: [], isOwner: false });
          return;
        }
        throw new Error(data.error || 'Failed to fetch team');
      }

      setTeamData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch team');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const createTeam = useCallback(async (name: string) => {
    try {
      const response = await fetch('/api/teams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create team');
      }

      await fetchTeam(); // Refresh team data
      return { success: true };
    } catch (err) {
      return { success: false, error: err instanceof Error ? err.message : 'Failed to create team' };
    }
  }, [fetchTeam]);

  const inviteMember = useCallback(async (email: string) => {
    try {
      const response = await fetch('/api/teams/members', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to invite member');
      }

      await fetchTeam(); // Refresh team data
      return { success: true, member: data.member };
    } catch (err) {
      return { success: false, error: err instanceof Error ? err.message : 'Failed to invite member' };
    }
  }, [fetchTeam]);

  const removeMember = useCallback(async (memberId: number) => {
    try {
      const response = await fetch(`/api/teams/members?memberId=${memberId}`, {
        method: 'DELETE',
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to remove member');
      }

      await fetchTeam(); // Refresh team data
      return { success: true };
    } catch (err) {
      return { success: false, error: err instanceof Error ? err.message : 'Failed to remove member' };
    }
  }, [fetchTeam]);

  useEffect(() => {
    fetchTeam();
  }, [fetchTeam]);

  return {
    team: teamData?.team,
    members: teamData?.members || [],
    isOwner: teamData?.isOwner || false,
    role: teamData?.role,
    isLoading,
    error,
    refetch: fetchTeam,
    createTeam,
    inviteMember,
    removeMember,
  };
}
