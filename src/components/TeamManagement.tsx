// src/components/TeamManagement.tsx
// Team management UI component for creating teams and managing members

'use client';

import { Crown, Loader2, Mail, Plus, Shield, Trash2, User, Users } from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';

import { ConfirmationModal } from '@/components/ConfirmationModal';
import { useTeam } from '@/hooks/useTeam';

export function TeamManagement() {
  const {
    team,
    members,
    isOwner,
    isLoading,
    error,
    createTeam,
    inviteMember,
    removeMember,
  } = useTeam();

  const [teamName, setTeamName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [isInviting, setIsInviting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleCreateTeam = async () => {
    if (!teamName.trim()) {
      return;
    }

    setIsCreating(true);
    setActionError(null);

    const result = await createTeam(teamName);

    if (result.success) {
      setTeamName('');
      setSuccessMessage('Team created successfully!');
      setTimeout(() => setSuccessMessage(null), 3000);
    } else {
      setActionError(result.error || 'Failed to create team');
    }

    setIsCreating(false);
  };

  const handleInvite = async () => {
    if (!inviteEmail.trim()) {
      return;
    }

    setIsInviting(true);
    setActionError(null);

    const result = await inviteMember(inviteEmail);

    if (result.success) {
      setInviteEmail('');
      setSuccessMessage('Member invited successfully!');
      setTimeout(() => setSuccessMessage(null), 3000);
    } else {
      setActionError(result.error || 'Failed to invite member');
    }

    setIsInviting(false);
  };

  const [memberToDelete, setMemberToDelete] = useState<number | null>(null);

  const handleRemoveClick = (memberId: number) => {
    setMemberToDelete(memberId);
  };

  const confirmRemove = async () => {
    if (!memberToDelete) {
      return;
    }

    const result = await removeMember(memberToDelete);

    if (!result.success) {
      setActionError(result.error || 'Failed to remove member');
    } else {
      setSuccessMessage('Member removed successfully');
      setTimeout(() => setSuccessMessage(null), 3000);
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'owner':
        return <Crown className="h-4 w-4 text-yellow-500" />;
      case 'admin':
        return <Shield className="h-4 w-4 text-blue-500" />;
      default:
        return <User className="h-4 w-4 text-zinc-400" />;
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-6 w-6 animate-spin text-zinc-400" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-red-400">
        {error}
      </div>
    );
  }

  // No team yet - show create team form
  if (!team) {
    return (
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
            <Users className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">Create Your Team</h2>
            <p className="text-sm text-muted-foreground">
              Invite up to 5 members to collaborate
            </p>
          </div>
        </div>

        {actionError && (
          <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
            {actionError}
          </div>
        )}

        <div className="flex gap-3">
          <input
            type="text"
            value={teamName}
            onChange={e => setTeamName(e.target.value)}
            placeholder="Enter team name..."
            className="flex-1 rounded-lg border border-border bg-background px-4 py-2 text-sm text-foreground placeholder-muted-foreground focus:border-primary focus:outline-none"
          />
          <button
            onClick={handleCreateTeam}
            disabled={isCreating || !teamName.trim()}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
          >
            {isCreating
              ? <Loader2 className="h-4 w-4 animate-spin" />
              : <Plus className="h-4 w-4" />}
            Create Team
          </button>
        </div>
      </div>
    );
  }

  // Has team - show team management
  return (
    <div className="rounded-xl border border-border bg-card p-6">
      {/* Team Header */}
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
            <Users className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">{team.name}</h2>
            <p className="text-sm text-muted-foreground">
              {members.length}
              {' '}
              /
              {' '}
              {team.maxMembers}
              {' '}
              members
            </p>
          </div>
        </div>
      </div>

      {/* Messages */}
      {actionError && (
        <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
          {actionError}
        </div>
      )}
      {successMessage && (
        <div className="mb-4 rounded-lg border border-green-500/30 bg-green-500/10 p-3 text-sm text-green-400">
          {successMessage}
        </div>
      )}

      {/* Invite Form (Owner only) */}
      {isOwner && members.length < team.maxMembers && (
        <div className="mb-6">
          <span className="mb-2 block text-sm font-medium text-muted-foreground">
            Invite Team Member
          </span>
          <div className="flex gap-3">
            <div className="relative flex-1">
              <Mail className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="email"
                value={inviteEmail}
                onChange={e => setInviteEmail(e.target.value)}
                placeholder="Enter email address..."
                className="w-full rounded-lg border border-border bg-background py-2 pr-4 pl-10 text-sm text-foreground placeholder-muted-foreground focus:border-primary focus:outline-none"
              />
            </div>
            <button
              onClick={handleInvite}
              disabled={isInviting || !inviteEmail.trim()}
              className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
              {isInviting
                ? <Loader2 className="h-4 w-4 animate-spin" />
                : <Plus className="h-4 w-4" />}
              Invite
            </button>
          </div>
        </div>
      )}

      {/* Member List */}
      <div className="space-y-2">
        <h3 className="mb-3 text-sm font-medium text-muted-foreground">Team Members</h3>
        {members.map(member => (
          <div
            key={member.id}
            className="flex items-center justify-between rounded-lg border border-border bg-background/50 p-3"
          >
            <div className="flex items-center gap-3">
              {member.imageUrl
                ? (
                    <Image
                      src={member.imageUrl}
                      alt={member.firstName || 'User'}
                      width={32}
                      height={32}
                      className="h-8 w-8 rounded-full object-cover"
                    />
                  )
                : (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10">
                      <User className="h-4 w-4 text-primary" />
                    </div>
                  )}
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-foreground">
                    {member.firstName}
                    {' '}
                    {member.lastName}
                  </span>
                  {getRoleIcon(member.role)}
                </div>
                <span className="text-xs text-muted-foreground">{member.email}</span>
              </div>
            </div>

            {isOwner && member.role !== 'owner' && (
              <button
                onClick={() => handleRemoveClick(member.id)}
                className="rounded p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                title="Remove member"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        ))}
      </div>

      <ConfirmationModal
        isOpen={!!memberToDelete}
        onClose={() => setMemberToDelete(null)}
        onConfirm={confirmRemove}
        title="Remove Member"
        description="Are you sure you want to remove this member from the team?"
        confirmLabel="Remove"
        variant="destructive"
      />
    </div>
  );
}
