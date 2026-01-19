/**
 * Settings Page
 *
 * User settings and integrations management.
 * - WhatsApp Group Integration
 * - Future: Other settings and integrations
 */

'use client';

import { Link as LinkIcon, MessageCircle, Settings as SettingsIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { WhatsAppGroupLinkModal } from '@/components/WhatsAppGroupLinkModal';
import { WhatsAppGroupStatus } from '@/components/WhatsAppGroupStatus';

type LinkedGroup = {
  groupId: string | null;
  groupName: string | null;
  inviteCode: string | null;
  linkedAt: Date | null;
  isLinked: boolean;
} | null;

export default function SettingsPage() {
  const [linkedGroup, setLinkedGroup] = useState<LinkedGroup>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchLinkedGroup = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/whatsapp/group');
      const data = await response.json();

      if (data.success) {
        setLinkedGroup(data.data);
      } else {
        setError(data.error || 'Failed to fetch linked group');
      }
    } catch (err) {
      console.error('Error fetching linked group:', err);
      setError('Failed to load WhatsApp group info');
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch linked group on mount
  useEffect(() => {
    fetchLinkedGroup();
  }, []);

  const handleLinkGroup = async (inviteLink: string, groupName?: string) => {
    const response = await fetch('/api/whatsapp/group', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ inviteLink, groupName }),
    });

    const data = await response.json();

    if (!data.success) {
      throw new Error(data.error || 'Failed to link group');
    }

    // Refresh linked group data
    await fetchLinkedGroup();
  };

  const handleUnlinkGroup = async () => {
    const response = await fetch('/api/whatsapp/group', {
      method: 'DELETE',
    });

    const data = await response.json();

    if (!data.success) {
      throw new Error(data.error || 'Failed to unlink group');
    }

    // Refresh linked group data
    await fetchLinkedGroup();
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-4xl">
        {/* Page Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3">
            <SettingsIcon className="h-8 w-8 text-gray-700" />
            <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
          </div>
          <p className="mt-2 text-gray-600">
            Manage your integrations and preferences
          </p>
        </div>

        {/* WhatsApp Integration Section */}
        <div className="rounded-lg bg-white p-6 shadow">
          <div className="mb-6 flex items-center gap-3">
            <MessageCircle className="h-6 w-6 text-green-600" />
            <h2 className="text-2xl font-semibold text-gray-900">
              WhatsApp Integration
            </h2>
          </div>

          <div className="space-y-6">
            {/* Description */}
            <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
              <p className="text-sm text-blue-900">
                Connect your WhatsApp group to send staff rotas, inventory
                updates, and custom notifications directly to your team.
              </p>
            </div>

            {/* Status Display */}
            {isLoading
              ? (
                  <div className="text-center text-gray-500">Loading...</div>
                )
              : error
                ? (
                    <div className="rounded-lg border border-red-200 bg-red-50 p-4">
                      <p className="text-sm text-red-700">{error}</p>
                    </div>
                  )
                : (
                    <div className="space-y-4">
                      <div>
                        <div className="mb-2 block text-sm font-medium text-gray-700">
                          Connection Status
                        </div>
                        <WhatsAppGroupStatus
                          isLinked={linkedGroup?.isLinked || false}
                          groupName={linkedGroup?.groupName}
                        />
                      </div>

                      {linkedGroup?.isLinked && (
                        <div className="grid grid-cols-2 gap-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
                          <div>
                            <p className="text-xs text-gray-500">Group Name</p>
                            <p className="font-medium text-gray-900">
                              {linkedGroup.groupName || 'WhatsApp Group'}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500">Linked Since</p>
                            <p className="font-medium text-gray-900">
                              {linkedGroup.linkedAt
                                ? new Date(linkedGroup.linkedAt).toLocaleDateString()
                                : 'N/A'}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

            {/* Action Button */}
            <div>
              <Button
                onClick={() => setShowLinkModal(true)}
                disabled={isLoading}
                className="flex items-center gap-2"
              >
                <LinkIcon className="h-4 w-4" />
                {linkedGroup?.isLinked ? 'Update Group' : 'Link WhatsApp Group'}
              </Button>
            </div>

            {/* Setup Instructions */}
            <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
              <h3 className="mb-2 font-semibold text-gray-900">
                How It Works
              </h3>
              <ol className="ml-4 list-decimal space-y-1 text-sm text-gray-700">
                <li>Create a WhatsApp group with your team members</li>
                <li>Get the group invite link from WhatsApp</li>
                <li>Click "Link WhatsApp Group" and paste the invite link</li>
                <li>
                  Send staff rotas and notifications directly to the group
                </li>
              </ol>
              <p className="mt-3 text-xs text-gray-500">
                Note: WhatsApp Business API limits groups to 8 participants
              </p>
            </div>
          </div>
        </div>

        {/* Future: Additional Settings Sections */}
        {/* Add more settings sections here as needed */}
      </div>

      {/* WhatsApp Link Modal */}
      {showLinkModal && (
        <WhatsAppGroupLinkModal
          currentGroup={
            linkedGroup?.isLinked
              ? {
                  groupName: linkedGroup.groupName,
                  inviteCode: linkedGroup.inviteCode,
                  linkedAt: linkedGroup.linkedAt,
                }
              : null
          }
          onClose={() => setShowLinkModal(false)}
          onLink={handleLinkGroup}
          onUnlink={handleUnlinkGroup}
        />
      )}
    </div>
  );
}
