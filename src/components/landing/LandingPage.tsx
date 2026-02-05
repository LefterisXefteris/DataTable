'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Features } from './Features';
import { Footer } from './Footer';
import { Hero } from './Hero';
import { Navbar } from './Navbar';
import { ParticleBackground } from './ParticleBackground';

export function LandingPage() {
  const [showBanner, setShowBanner] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowBanner(false);
    }, 10000);

    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-background font-sans text-foreground selection:bg-primary/20 selection:text-foreground">
      <ParticleBackground />

      <AnimatePresence>
        {showBanner && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="relative z-50 bg-linear-to-r from-indigo-500 via-purple-500 to-pink-500 text-white"
          >
            <div className="container mx-auto flex items-center justify-center gap-2 px-4 py-2 text-sm font-bold tracking-wider uppercase">
              <Sparkles className="h-4 w-4 animate-pulse" />
              <span>New Features: V2.2_AVAILABLE</span>
              <Sparkles className="h-4 w-4 animate-pulse" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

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
