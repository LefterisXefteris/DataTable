'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

type Particle = {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  speedX: number;
  speedY: number;
  depth: number;
};

const COLORS = [
  'border-border/40',
  'border-primary/20',
];

export function ParticleBackground() {
  const containerRef = useRef<HTMLDivElement>(null);
  const particleRefs = useRef<(HTMLDivElement | null)[]>([]);
  const mouseRef = useRef({ x: 0, y: 0 });
  const frameRef = useRef<number>(0);
  const dimensionsRef = useRef({ width: 0, height: 0 });

  const [particles, setParticles] = useState<Particle[]>([]);
  const [mounted, setMounted] = useState(false);
  const particlesRef = useRef<Particle[]>([]);

  useEffect(() => {
    // Generate particles
    const { innerWidth, innerHeight } = window;
    const particleCount = 40;
    const newParticles: Particle[] = [];

    for (let i = 0; i < particleCount; i++) {
      const width = Math.floor(Math.random() * 80) + 60;
      const height = 24;

      newParticles.push({
        id: i,
        x: Math.random() * innerWidth,
        y: Math.random() * innerHeight,
        width,
        height,
        color: COLORS[Math.floor(Math.random() * COLORS.length)]!,
        speedX: (Math.random() - 0.5) * 0.1,
        speedY: (Math.random() - 0.5) * 0.1,
        depth: Math.random() * 0.8 + 0.2,
      });
    }

    // Initialize refs
    particleRefs.current = Array.from({ length: particleCount });
    particlesRef.current = newParticles;

    // Wrap in setTimeout to avoid "synchronous setState in effect" linter warning
    const timer = setTimeout(() => {
      setParticles(newParticles);
      setMounted(true);
    }, 0);

    const handleMouseMove = (e: MouseEvent) => {
      mouseRef.current = { x: e.clientX, y: e.clientY };
    };

    const handleResize = () => {
      dimensionsRef.current = { width: window.innerWidth, height: window.innerHeight };
    };

    dimensionsRef.current = { width: innerWidth, height: innerHeight };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('resize', handleResize);

    const animate = () => {
      const { width, height } = dimensionsRef.current;
      const mouseX = mouseRef.current.x;
      const mouseY = mouseRef.current.y;
      const centerX = width / 2;
      const centerY = height / 2;

      particlesRef.current.forEach((particle, i) => {
        const el = particleRefs.current[i];
        if (!el) {
          return;
        }

        // Antigravity / Repulsion Effect
        const dx = particle.x - mouseX;
        const dy = particle.y - mouseY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const interactionRadius = 250;

        if (dist < interactionRadius) {
          const force = (interactionRadius - dist) / interactionRadius;
          const repulsionStrength = 25;

          const moveX = (dx / dist) * force * repulsionStrength * particle.depth;
          const moveY = (dy / dist) * force * repulsionStrength * particle.depth;

          particle.x += moveX;
          particle.y += moveY;
        }

        // Standard movement
        particle.x += particle.speedX;
        particle.y += particle.speedY;

        // Boundary checks
        if (particle.x < -150) {
          particle.x = width + 20;
        }
        if (particle.x > width + 20) {
          particle.x = -150;
        }
        if (particle.y < -30) {
          particle.y = height + 20;
        }
        if (particle.y > height + 20) {
          particle.y = -30;
        }

        // Apply visual transform
        const parallaxX = (mouseX - centerX) * particle.depth * 0.03;
        const parallaxY = (mouseY - centerY) * particle.depth * 0.03;

        el.style.transform = `translate3d(${particle.x + parallaxX}px, ${particle.y + parallaxY}px, 0)`;
      });

      frameRef.current = requestAnimationFrame(animate);
    };

    // Start animation
    frameRef.current = requestAnimationFrame(animate);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('resize', handleResize);
      if (frameRef.current) {
        cancelAnimationFrame(frameRef.current);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-background"
      aria-hidden="true"
    >
      <div
        className="absolute inset-0 z-0 opacity-[0.03]"
        style={{
          backgroundImage: 'linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />

      {mounted && particles.map((particle, i) => (
        <div
          key={particle.id}
          ref={(el) => {
            particleRefs.current[i] = el;
          }}
          className={cn(
            'absolute border bg-background/5',
            particle.color,
          )}
          style={{
            width: `${particle.width}px`,
            height: `${particle.height}px`,
            opacity: particle.depth * 0.5,
            top: 0,
            left: 0,
            transform: `translate3d(${particle.x}px, ${particle.y}px, 0)`,
          }}
        />
      ))}
    </div>
  );
}
