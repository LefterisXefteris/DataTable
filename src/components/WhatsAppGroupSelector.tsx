'use client';

import { AlertCircle, Link as LinkIcon, MessageCircle, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from './ui/button';

type WhatsAppGroupSelectorProps = {
  onClose: () => void;
  onSend: () => void;
  onLinkGroup?: () => void; // Optional callback to open link modal
};

type LinkedGroup = {
  groupId: string | null;
  groupName: string | null;
  inviteCode: string | null;
  linkedAt: Date | null;
  isLinked: boolean;
} | null;

export function WhatsAppGroupSelector({
  onClose,
  onSend,
  onLinkGroup,
}: WhatsAppGroupSelectorProps) {
  const [linkedGroup, setLinkedGroup] = useState<LinkedGroup>(null);
  const [isLoading, setIsLoading] = useState(true);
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

  const handleSend = () => {
    onSend();
  };

  const handleLinkGroup = () => {
    if (onLinkGroup) {
      onLinkGroup();
    } else {
      // Fallback: redirect to settings page
      window.location.href = '/dashboard/settings';
    }
  };

  if (isLoading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
        <div className="relative w-full max-w-md rounded-lg border border-zinc-800 bg-zinc-900 p-6 shadow-xl">
          <div className="mb-4 text-center">
            <p className="text-zinc-400">Loading...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="relative w-full max-w-md rounded-lg border border-zinc-800 bg-zinc-900 p-6 shadow-xl">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-zinc-400 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-4 flex items-center gap-3">
          <MessageCircle className="h-6 w-6 text-green-500" />
          <h2 className="text-xl font-semibold text-white">Send to WhatsApp</h2>
        </div>

        {error
          ? (
              <div className="mb-4 rounded-lg border border-red-500/50 bg-red-500/10 p-3">
                <p className="text-sm text-red-400">{error}</p>
              </div>
            )
          : linkedGroup && linkedGroup.isLinked
            ? (
              // Group is linked - show send button
                <div>
                  <div className="mb-4 rounded-lg border border-green-500/30 bg-green-500/10 p-3">
                    <p className="text-sm text-green-400">
                      Sending to:
                      {' '}
                      <span className="font-semibold">
                        {linkedGroup.groupName || 'WhatsApp Group'}
                      </span>
                    </p>
                  </div>

                  <div className="flex gap-3">
                    <Button variant="outline" onClick={onClose} className="flex-1">
                      Cancel
                    </Button>
                    <Button
                      onClick={handleSend}
                      className="flex-1 bg-green-600 hover:bg-green-500"
                    >
                      <MessageCircle className="mr-2 h-4 w-4" />
                      Send
                    </Button>
                  </div>
                </div>
              )
            : (
              // No group linked - show link button
                <div>
                  <div className="mb-4 rounded-lg border border-yellow-500/30 bg-yellow-500/10 p-3">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-yellow-400" />
                      <div>
                        <p className="text-sm font-medium text-yellow-400">
                          No WhatsApp Group Linked
                        </p>
                        <p className="mt-1 text-xs text-yellow-400/80">
                          Link a WhatsApp group to send notifications to your team.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <Button variant="outline" onClick={onClose} className="flex-1">
                      Cancel
                    </Button>
                    <Button
                      onClick={handleLinkGroup}
                      className="flex-1 bg-blue-600 hover:bg-blue-500"
                    >
                      <LinkIcon className="mr-2 h-4 w-4" />
                      Link Group
                    </Button>
                  </div>
                </div>
              )}
      </div>
    </div>
  );
}
