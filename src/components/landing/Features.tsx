import {
  BarChart3,
  Bot,
  Database,
  Globe2,
  Layout,
  MessageCircle,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const features = [
  {
    icon: Bot,
    title: 'AI Data Assistant',
    description: 'Chat with your data, get instant insights, and let AI clean your sheets automatically.',
  },
  {
    icon: Zap,
    title: 'Smart Automation',
    description: 'Trigger workflows and optimize data structure without lifting a finger.',
  },
  {
    icon: MessageCircle,
    title: 'WhatsApp Integration',
    description: 'Send messages directly from your spreadsheet to keep your team in the loop.',
  },
  {
    icon: BarChart3,
    title: 'Visual Analytics',
    description: 'Turn your raw data into insightful charts and dashboards instantly.',
  },
  {
    icon: Database,
    title: 'Advanced Filtering',
    description: 'Filter, sort, and group your data with powerful SQL-like precision.',
  },
  {
    icon: Layout,
    title: 'Spreadsheet Interface',
    description: 'Familiar "Excel-like" grid for seamless data entry and management.',
  },
  {
    icon: Globe2,
    title: 'Real-time Collaboration',
    description: 'Work together with your team in real-time. See changes as they happen.',
  },
  {
    icon: ShieldCheck,
    title: 'Enterprise Security',
    description: 'Bank-grade encryption and role-based access control to keep data safe.',
  },
];

export function Features() {
  return (
    <section id="features" className="bg-muted/30 py-24">
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-16 text-center duration-700 animate-in fade-in slide-in-from-bottom-8">
          <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl md:text-5xl">
            Everything you need to
            {' '}
            <br />
            <span className="text-foreground">master your data</span>
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
            Packed with powerful features to help you organize, analyze, and automate your workflow without writing code.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <Card
                key={feature.title}
                className="group relative overflow-hidden rounded-md border border-border bg-background/50 transition-all hover:border-primary/50"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="absolute inset-0 bg-primary/5 opacity-0 transition-opacity group-hover:opacity-100" />
                <CardHeader>
                  <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-md border border-border bg-background text-foreground transition-colors group-hover:border-primary group-hover:text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <CardTitle className="text-lg font-semibold tracking-tight text-foreground">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-base text-muted-foreground">
                    {feature.description}
                  </CardDescription>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
