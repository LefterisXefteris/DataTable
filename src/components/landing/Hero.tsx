import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Link } from '@/libs/I18nNavigation';

export function Hero() {
  return (
    <section className="relative overflow-hidden pt-20 pb-32 md:pt-32 md:pb-48">
      {/* Background Gradients */}
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,var(--tw-gradient-stops))] from-background via-background to-background" />
      {/* Grid Texture */}
      <div className="absolute inset-0 -z-10 opacity-[0.02]" style={{ backgroundImage: 'radial-gradient(circle at center, currentColor 1px, transparent 1px)', backgroundSize: '16px 16px' }}></div>

      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center text-center">

          {/* Badge */}
          <div className="mb-8 inline-flex items-center rounded-md border border-border bg-muted/20 px-3 py-1 font-mono text-xs text-muted-foreground backdrop-blur-md">
            <span className="mr-2 flex h-2 w-2 animate-pulse rounded-full bg-primary" />
            V2.0_AVAILABLE
          </div>

          {/* Heading */}
          <h1 className="max-w-4xl text-5xl font-extrabold tracking-tighter text-foreground delay-100 duration-700 animate-in fade-in slide-in-from-bottom-8 sm:text-6xl md:text-7xl lg:text-8xl">
            Manage your data
            {' '}
            <br />
            <span className="text-muted-foreground">
              with superpowers
            </span>
          </h1>

          {/* Subheading */}
          <p className="mt-8 max-w-2xl text-lg text-muted-foreground delay-200 duration-700 animate-in fade-in slide-in-from-bottom-8 sm:text-xl md:text-2xl">
            The modern spreadsheet solution for high-performance teams.
            Collaborate, analyze, and automate your workflows in real-time.
          </p>

          {/* CTA Buttons */}
          <div className="mt-10 flex flex-col items-center gap-4 delay-300 duration-700 animate-in fade-in slide-in-from-bottom-8 sm:flex-row">
            <Link href="/sign-up">
              <Button size="lg" className="h-12 px-8 text-base font-semibold transition-all">
                Start for Free
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
            <Link href="/#features">
              <Button variant="outline" size="lg" className="h-12 bg-background/50 px-8 text-base backdrop-blur-sm">
                Live Demo
              </Button>
            </Link>
          </div>

          {/* Trust Badges / Social Proof */}
          <div className="mt-16 flex items-center gap-8 text-sm text-muted-foreground delay-400 duration-700 animate-in fade-in slide-in-from-bottom-8">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-green-500" />
              <span>No credit card required</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-green-500" />
              <span>14-day free trial</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-green-500" />
              <span>Cancel anytime</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
