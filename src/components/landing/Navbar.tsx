'use client';

import { useUser } from '@clerk/nextjs';
import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Link } from '@/libs/I18nNavigation';
// import { ThemeSwitcher } from '@/components/ThemeSwitcher';

// If ThemeSwitcher doesn't exist, I'll skip it or use a simple toggle.
// I'll stick to simple first.
// I will check if ThemeSwitcher exists in next turn.
// For now I'll omit it to avoid errors.

export function Navbar() {
  const { isSignedIn, isLoaded } = useUser();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur-md supports-backdrop-filter:bg-background/60">
      <div className="container mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary font-bold text-primary-foreground">
              DT
            </div>
            <span className="text-xl font-bold tracking-tight text-foreground">
              DataTable
            </span>
          </Link>
        </div>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-6 md:flex">
          <Link href="#features" className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
            Features
          </Link>
          <Link href="#pricing" className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
            Pricing
          </Link>
          <div className="flex items-center gap-4 border-l border-border/50 pl-4">
            {isLoaded && isSignedIn
              ? (
                  <Link href="/dashboard">
                    <Button size="sm" className="font-semibold shadow-lg shadow-purple-500/20">
                      Dashboard
                    </Button>
                  </Link>
                )
              : (
                  <>
                    <Link href="/sign-in">
                      <Button variant="ghost" size="sm">
                        Sign In
                      </Button>
                    </Link>
                    <Link href="/sign-up">
                      <Button size="sm" className="font-semibold">
                        Get Started
                      </Button>
                    </Link>
                  </>
                )}
          </div>
        </nav>

        {/* Mobile Menu Button */}
        <button
          className="p-2 text-muted-foreground hover:text-foreground md:hidden"
          onClick={() => setIsMenuOpen(!isMenuOpen)}
        >
          {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile Menu */}
      {isMenuOpen && (
        <div className="border-t border-border/40 bg-background px-4 py-6 shadow-xl md:hidden">
          <div className="flex flex-col space-y-4">
            <Link
              href="#features"
              className="rounded-md px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
              onClick={() => setIsMenuOpen(false)}
            >
              Features
            </Link>
            <Link
              href="#pricing"
              className="rounded-md px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
              onClick={() => setIsMenuOpen(false)}
            >
              Pricing
            </Link>
            <div className="flex flex-col gap-3 border-t border-border/50 pt-4">
              {isLoaded && isSignedIn
                ? (
                    <Link href="/dashboard" onClick={() => setIsMenuOpen(false)}>
                      <Button className="w-full justify-center font-semibold shadow-lg shadow-purple-500/20">
                        Go to Dashboard
                      </Button>
                    </Link>
                  )
                : (
                    <>
                      <Link href="/sign-in" onClick={() => setIsMenuOpen(false)}>
                        <Button variant="outline" className="w-full justify-center">
                          Sign In
                        </Button>
                      </Link>
                      <Link href="/sign-up" onClick={() => setIsMenuOpen(false)}>
                        <Button className="w-full justify-center font-semibold shadow-lg shadow-purple-500/20">
                          Get Started
                        </Button>
                      </Link>
                    </>
                  )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
