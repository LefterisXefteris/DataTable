'use client';

import { SignOutButton } from '@clerk/nextjs';
import { LogOut, Sparkles, UserCircle } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { UserProfileSidebar } from '@/components/UserProfileSidebar';

type DashboardNavProps = {
  userProfileText: string;
  signOutText: string;
};

export function DashboardNav({ userProfileText, signOutText }: DashboardNavProps) {
  const [showProfileSidebar, setShowProfileSidebar] = useState(false);

  return (
    <>
      <div className="flex items-center gap-2">
        {/* Upgrade/Pricing Button */}
        <Link href="/pricing">
          <Button
            variant="outline"
            size="sm"
            className="border-red-500/50 bg-linear-to-r from-red-500/10 to-orange-500/10 text-red-400 transition-all hover:from-red-500/20 hover:to-orange-500/20 hover:text-red-300"
          >
            <Sparkles className="mr-2 h-4 w-4" />
            Upgrade
          </Button>
        </Link>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowProfileSidebar(true)}
          className="text-zinc-400 hover:text-zinc-100"
        >
          <UserCircle className="mr-2 h-4 w-4" />
          {userProfileText}
        </Button>

        <SignOutButton>
          <Button variant="ghost" size="sm" className="text-zinc-400 hover:text-zinc-100">
            <LogOut className="mr-2 h-4 w-4" />
            {signOutText}
          </Button>
        </SignOutButton>
      </div>

      {/* Profile Sidebar */}
      <UserProfileSidebar
        open={showProfileSidebar}
        onOpenChange={setShowProfileSidebar}
      />
    </>
  );
}
