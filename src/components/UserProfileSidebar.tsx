'use client';

import { SignOutButton, useUser } from '@clerk/nextjs';
import { Calendar, LogOut, Mail, MessageSquare, Settings, Shield, Sparkles, User, Zap } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import { ConnectWhatsAppModal } from '@/components/ConnectWhatsAppModal';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';

type UserProfileSidebarProps = {
  open: boolean;
  onOpenChangeAction: (open: boolean) => void;
};

export function UserProfileSidebar({ open, onOpenChangeAction }: UserProfileSidebarProps) {
  const { user, isLoaded } = useUser();
  const [subscription, setSubscription] = useState<any>(null);
  const [loadingSubscription, setLoadingSubscription] = useState(true);
  const [showWhatsAppModal, setShowWhatsAppModal] = useState(false);

  useEffect(() => {
    if (open && isLoaded) {
      fetch('/api/subscription')
        .then(res => res.json())
        .then((data) => {
          setSubscription(data);
          setLoadingSubscription(false);
        })
        .catch((error) => {
          console.error('Error fetching subscription:', error);
          setLoadingSubscription(false);
        });
    }
  }, [open, isLoaded]);

  if (!isLoaded) {
    return null;
  }

  const getInitials = () => {
    if (!user) {
      return '??';
    }
    const firstName = user.firstName || '';
    const lastName = user.lastName || '';
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() || user.emailAddresses[0]?.emailAddress.charAt(0).toUpperCase() || '?';
  };

  const formatDate = (date: Date | null | undefined) => {
    if (!date) {
      return 'N/A';
    }
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChangeAction}>
      <SheetContent
        side="right"
        className="flex w-full flex-col border-l border-border bg-background/95 p-0 text-foreground shadow-2xl backdrop-blur-md transition-all duration-500 sm:max-w-md"
      >
        <SheetHeader className="border-b border-border bg-muted/20 px-6 py-4 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-linear-to-br from-indigo-500 to-purple-600 shadow-lg shadow-purple-500/20">
              <User className="h-5 w-5 text-white" />
            </div>
            <div className="text-left">
              <SheetTitle className="text-base font-bold text-foreground">My Account</SheetTitle>
              <SheetDescription className="text-xs font-medium text-muted-foreground">
                Manage your settings and subscription
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-6 py-6">
          {/* User Avatar Section */}
          <div className="relative mb-8 flex flex-col items-center rounded-2xl border border-border bg-muted/40 p-6 shadow-md backdrop-blur-sm">
            <Avatar className="h-24 w-24 border-4 border-background shadow-xl">
              <AvatarImage src={user?.imageUrl} alt={user?.fullName || 'User'} />
              <AvatarFallback className="bg-linear-to-br from-indigo-500 to-purple-600 text-2xl font-bold text-white">
                {getInitials()}
              </AvatarFallback>
            </Avatar>

            <h3 className="mt-4 text-xl font-bold tracking-tight text-foreground">
              {user?.fullName || 'Anonymous User'}
            </h3>
            <p className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
              <Mail className="h-3.5 w-3.5" />
              {user?.primaryEmailAddress?.emailAddress || 'No email'}
              {user?.primaryEmailAddress?.verification?.status === 'verified' && (
                <Shield className="h-3.5 w-3.5 text-green-400" />
              )}
            </p>
          </div>

          <div className="space-y-6">
            {/* Account Stats */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-border bg-muted/20 p-4 backdrop-blur-xs transition-colors hover:bg-muted/40">
                <p className="text-[10px] font-bold tracking-wider text-muted-foreground/70 uppercase">Member Since</p>
                <p className="mt-1 text-sm font-medium text-foreground">{formatDate(user?.createdAt)}</p>
              </div>
              <div className="rounded-xl border border-border bg-muted/20 p-4 backdrop-blur-xs transition-colors hover:bg-muted/40">
                <p className="text-[10px] font-bold tracking-wider text-muted-foreground/70 uppercase">Last Sign In</p>
                <p className="mt-1 text-sm font-medium text-foreground">{formatDate(user?.lastSignInAt)}</p>
              </div>
            </div>

            <Separator className="bg-border" />

            {/* Subscription Section */}
            <div>
              <h4 className="mb-4 flex items-center gap-2 text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                <Sparkles className="h-4 w-4 text-purple-500" />
                Subscription Plan
              </h4>

              {loadingSubscription
                ? (
                    <div className="flex h-32 animate-pulse items-center justify-center rounded-xl border border-border bg-muted/20">
                      <div className="h-6 w-6 animate-spin rounded-full border-2 border-purple-500 border-t-transparent" />
                    </div>
                  )
                : (
                    <div className="rounded-xl border border-purple-500/30 bg-linear-to-br from-purple-500/10 to-indigo-500/10 p-5 shadow-inner">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <Zap className="h-5 w-5 fill-purple-400/20 text-purple-500" />
                            <span className="text-lg font-bold text-foreground capitalize">
                              {subscription?.plan || 'Free'}
                              {' '}
                              Plan
                            </span>
                          </div>

                          {subscription?.status && subscription.status !== 'active'
                            ? (
                                <p className="mt-1 inline-block rounded-full bg-yellow-500/10 px-2 py-0.5 text-xs font-medium text-yellow-500">
                                  {subscription.status}
                                </p>
                              )
                            : (
                                <p className="mt-1 text-xs text-muted-foreground">
                                  {subscription?.plan === 'free'
                                    ? 'Upgrade to unlock premium features'
                                    : 'Your plan is active and running'}
                                </p>
                              )}
                        </div>
                      </div>

                      {subscription?.stripeCurrentPeriodEnd && (
                        <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
                          <Calendar className="h-3.5 w-3.5" />
                          <span>
                            Renews on
                            {new Date(subscription.stripeCurrentPeriodEnd).toLocaleDateString()}
                          </span>
                        </div>
                      )}

                      <div className="mt-5">
                        <Link href="/pricing" className="block">
                          <Button className="w-full bg-white font-semibold text-zinc-900 shadow-lg shadow-purple-500/10 transition-all hover:bg-zinc-200 hover:shadow-purple-500/20">
                            {subscription?.plan === 'free' ? 'Upgrade to Pro' : 'Manage Subscription'}
                          </Button>
                        </Link>
                      </div>
                    </div>
                  )}
            </div>

            <Separator className="bg-white/10" />

            {/* Quick Actions */}
            <div className="space-y-3">
              <h4 className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">Settings</h4>

              {/* Connect WhatsApp Button */}
              <Button
                variant="ghost"
                className="group w-full justify-start gap-3 rounded-xl border border-transparent px-4 py-6 text-muted-foreground transition-all hover:border-green-500/20 hover:bg-green-500/10 hover:text-green-600"
                onClick={() => setShowWhatsAppModal(true)}
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-green-500/10 text-green-600 transition-colors group-hover:bg-green-500/20">
                  <MessageSquare className="h-4 w-4" />
                </div>
                <div className="text-left">
                  <span className="block text-sm font-medium">Connect WhatsApp</span>
                  <span className="block text-xs text-muted-foreground group-hover:text-green-600/70">Link Business Number</span>
                </div>
              </Button>

              <Button
                variant="ghost"
                className="group w-full justify-start gap-3 rounded-xl border border-transparent px-4 py-6 text-muted-foreground transition-all hover:border-border hover:bg-accent hover:text-accent-foreground"
                onClick={() => {
                  window.location.href = '/dashboard/user-profile';
                }}
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted text-muted-foreground transition-colors group-hover:bg-accent group-hover:text-accent-foreground">
                  <Settings className="h-4 w-4" />
                </div>
                <div className="text-left">
                  <span className="block text-sm font-medium">Account Settings</span>
                  <span className="block text-xs text-muted-foreground">Update profile details</span>
                </div>
              </Button>

              <SignOutButton>
                <Button
                  variant="ghost"
                  className="group w-full justify-start gap-3 rounded-xl border border-transparent px-4 py-6 text-red-400 transition-all hover:border-red-500/20 hover:bg-red-500/10 hover:text-red-300"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-500/10 text-red-500 transition-colors group-hover:bg-red-500/20">
                    <LogOut className="h-4 w-4" />
                  </div>
                  <div className="text-left">
                    <span className="block text-sm font-medium">Sign Out</span>
                    <span className="block text-xs text-red-500/60">End your session safely</span>
                  </div>
                </Button>
              </SignOutButton>
            </div>
          </div>
        </div>

        {/* Render Modal */}
        <ConnectWhatsAppModal isOpen={showWhatsAppModal} onCloseAction={() => setShowWhatsAppModal(false)} />
      </SheetContent>
    </Sheet>
  );
}
