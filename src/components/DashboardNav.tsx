'use client';

import { UserCircle } from 'lucide-react';
import { useState } from 'react';
import { ModeToggle } from '@/components/mode-toggle';
import { Button } from '@/components/ui/button';
import { UserProfileSidebar } from '@/components/UserProfileSidebar';

type DashboardNavProps = {
  userProfileText: string;
};

export function DashboardNav({ userProfileText }: DashboardNavProps) {
  const [showProfileSidebar, setShowProfileSidebar] = useState(false);

  return (
    <>
      <div className="flex items-center gap-2">
        <ModeToggle />
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowProfileSidebar(true)}
          className="text-zinc-400 hover:text-zinc-100"
        >
          <UserCircle className="mr-2 h-4 w-4" />
          {userProfileText}
        </Button>
      </div>

      {/* Profile Sidebar */}
      <UserProfileSidebar
        open={showProfileSidebar}
        onOpenChangeAction={setShowProfileSidebar}
      />
    </>
  );
}
