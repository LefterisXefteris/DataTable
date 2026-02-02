import { Features } from './Features';
import { Footer } from './Footer';
import { Hero } from './Hero';
import { Navbar } from './Navbar';
import { ParticleBackground } from './ParticleBackground';

export function LandingPage() {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-background font-sans text-foreground selection:bg-primary/20 selection:text-foreground">
      <ParticleBackground />
      <div className="relative z-10 flex flex-1 flex-col">
        <Navbar />
        <main className="flex-1">
          <Hero />
          <Features />
        </main>
        <Footer />
      </div>
    </div>
  );
}
