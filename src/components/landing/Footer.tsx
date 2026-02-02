import { Github, Linkedin, Twitter } from 'lucide-react';

import { Separator } from '@/components/ui/separator';
import { Link } from '@/libs/I18nNavigation';

export function Footer() {
  return (
    <footer className="border-t border-border bg-background pt-16 pb-8">
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12 grid grid-cols-2 gap-8 md:grid-cols-4 lg:grid-cols-5">
          <div className="col-span-2 lg:col-span-2">
            <Link href="/" className="mb-4 flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-foreground font-mono text-sm font-bold text-background">
                DT
              </div>
              <span className="text-lg font-bold tracking-tight text-foreground">
                DataTable
              </span>
            </Link>
            <p className="mb-6 max-w-xs text-sm text-muted-foreground">
              The modern spreadsheet solution for high-performance teams.
              Built with Next.js, Shadcn UI, and Tailwind CSS.
            </p>
            <div className="flex items-center gap-4">
              <a href="https://github.com" target="_blank" rel="noreferrer" className="text-muted-foreground transition-colors hover:text-foreground">
                <Github className="h-5 w-5" />
              </a>
              <a href="https://twitter.com" target="_blank" rel="noreferrer" className="text-muted-foreground transition-colors hover:text-foreground">
                <Twitter className="h-5 w-5" />
              </a>
              <a href="https://linkedin.com" target="_blank" rel="noreferrer" className="text-muted-foreground transition-colors hover:text-foreground">
                <Linkedin className="h-5 w-5" />
              </a>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <h4 className="font-semibold text-foreground">Product</h4>
            <Link href="#features" className="text-sm text-muted-foreground transition-colors hover:text-foreground">Features</Link>
            <Link href="#pricing" className="text-sm text-muted-foreground transition-colors hover:text-foreground">Pricing</Link>
            <Link href="/dashboard" className="text-sm text-muted-foreground transition-colors hover:text-foreground">Dashboard</Link>
          </div>

          <div className="flex flex-col gap-4">
            <h4 className="font-semibold text-foreground">Resources</h4>
            <Link href="#" className="text-sm text-muted-foreground transition-colors hover:text-foreground">Documentation</Link>
            <Link href="#" className="text-sm text-muted-foreground transition-colors hover:text-foreground">Blog</Link>
            <Link href="#" className="text-sm text-muted-foreground transition-colors hover:text-foreground">Support</Link>
          </div>

          <div className="flex flex-col gap-4">
            <h4 className="font-semibold text-foreground">Legal</h4>
            <Link href="#" className="text-sm text-muted-foreground transition-colors hover:text-foreground">Terms</Link>
            <Link href="#" className="text-sm text-muted-foreground transition-colors hover:text-foreground">Privacy</Link>
            <Link href="#" className="text-sm text-muted-foreground transition-colors hover:text-foreground">Cookies</Link>
          </div>
        </div>

        <Separator className="bg-border" />

        <div className="mt-8 flex flex-col items-center justify-between gap-4 text-xs text-muted-foreground md:flex-row">
          <p>
            ©
            {new Date().getFullYear()}
            {' '}
            DataTable Inc. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            {/* Additional refined footer links or locale switcher could go here */}
          </div>
        </div>
      </div>
    </footer>
  );
}
