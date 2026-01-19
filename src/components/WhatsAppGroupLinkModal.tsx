/**
 * WhatsApp Group Link Modal
 *
 * Modal for linking/unlinking WhatsApp groups to the user's account.
 * - Displays currently linked group (if any)
 * - Allows user to link a new group via invite link
 * - Allows unlinking the current group
 * - Shows instructions for getting invite link
 */

'use client';

import { Check, ExternalLink, Link as LinkIcon, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { Button } from './ui/button';

type WhatsAppGroupLinkModalProps = {
  currentGroup: {
    groupName: string | null;
    inviteCode: string | null;
    linkedAt: Date | null;
  } | null;
  onClose: () => void;
  onLink: (inviteLink: string, groupName?: string) => Promise<void>;
  onUnlink: () => Promise<void>;
};

export function WhatsAppGroupLinkModal({
  currentGroup,
  onClose,
  onLink,
  onUnlink,
}: WhatsAppGroupLinkModalProps) {
  const [inviteLink, setInviteLink] = useState('');
  const [groupName, setGroupName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showInstructions, setShowInstructions] = useState(false);

  /**
   * Handle linking a new group
   */
  const handleLink = async () => {
    if (!inviteLink.trim()) {
      setError('Please enter an invite link');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      await onLink(inviteLink, groupName || undefined);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to link group');
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Handle unlinking current group
   */
  const handleUnlink = async () => {
    // eslint-disable-next-line no-alert
    if (!window.confirm('Are you sure you want to unlink this group?')) {
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      await onUnlink();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to unlink group');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="relative w-full max-w-2xl rounded-lg bg-white p-6 shadow-xl">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-900">
            WhatsApp Group Integration
          </h2>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
            disabled={isLoading}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Current Group Status */}
        {currentGroup && (
          <div className="mb-6 rounded-lg border border-green-200 bg-green-50 p-4">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 text-green-800">
                  <Check className="h-5 w-5" />
                  <span className="font-semibold">Group Linked</span>
                </div>
                <p className="mt-1 text-sm text-green-700">
                  {currentGroup.groupName || 'WhatsApp Group'}
                </p>
                {currentGroup.linkedAt && (
                  <p className="mt-1 text-xs text-green-600">
                    Linked on
                    {' '}
                    {new Date(currentGroup.linkedAt).toLocaleDateString()}
                  </p>
                )}
              </div>
              <Button
                onClick={handleUnlink}
                disabled={isLoading}
                variant="destructive"
                size="sm"
                className="flex items-center gap-2"
              >
                <Trash2 className="h-4 w-4" />
                Unlink
              </Button>
            </div>
          </div>
        )}

        {/* Link New Group Form */}
        <div className="space-y-4">
          <div>
            <label
              htmlFor="inviteLink"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              WhatsApp Group Invite Link *
            </label>
            <input
              id="inviteLink"
              type="text"
              value={inviteLink}
              onChange={e => setInviteLink(e.target.value)}
              placeholder="https://chat.whatsapp.com/XXX"
              className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
              disabled={isLoading}
            />
            <p className="mt-1 text-xs text-gray-500">
              The invite link to your WhatsApp group
            </p>
          </div>

          <div>
            <label
              htmlFor="groupName"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Group Name (Optional)
            </label>
            <input
              id="groupName"
              type="text"
              value={groupName}
              onChange={e => setGroupName(e.target.value)}
              placeholder="e.g., Restaurant Staff"
              className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
              disabled={isLoading}
            />
            <p className="mt-1 text-xs text-gray-500">
              A friendly name for your group (for display purposes)
            </p>
          </div>

          {/* Instructions Toggle */}
          <button
            onClick={() => setShowInstructions(!showInstructions)}
            className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700"
          >
            <ExternalLink className="h-4 w-4" />
            How do I get the invite link?
          </button>

          {/* Instructions */}
          {showInstructions && (
            <div className="rounded-lg bg-blue-50 p-4 text-sm text-gray-700">
              <p className="mb-2 font-semibold text-blue-900">
                To get your WhatsApp group invite link:
              </p>
              <ol className="ml-4 list-decimal space-y-1 text-blue-800">
                <li>Open your WhatsApp group</li>
                <li>Tap the group name at the top</li>
                <li>Scroll down and tap "Invite via link"</li>
                <li>Tap "Share link" or "Copy link"</li>
                <li>Paste the link here</li>
              </ol>
              <p className="mt-3 text-xs text-blue-700">
                Note: WhatsApp Business API limits groups to 8 participants
              </p>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-4">
            <Button
              onClick={onClose}
              disabled={isLoading}
              variant="outline"
            >
              Cancel
            </Button>
            <Button
              onClick={handleLink}
              disabled={isLoading || !inviteLink.trim()}
              className="flex items-center gap-2"
            >
              <LinkIcon className="h-4 w-4" />
              {isLoading ? 'Linking...' : currentGroup ? 'Update Group' : 'Link Group'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
