import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Cloud,
  Code2,
  Lock,
  Palette,
  PenTool,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Video,
  Zap,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { PublicFooter } from '@/components/layout/PublicFooter';
import { PublicNavbar } from '@/components/layout/PublicNavbar';
import { Avatar } from '@/components/shared/Avatar';
import { RatingStars } from '@/components/shared/RatingStars';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { FREELANCE_CATEGORIES } from '@/lib/constants';
import { DEMO_JOBS, DEMO_TALENT } from '@/lib/demoData';
import { formatCurrency, formatRelativeTime } from '@/lib/format';

const CATEGORY_ICONS: Record<string, typeof Code2> = {
  Code2,
  Palette,
  Sparkles,
  Smartphone,
  Video,
  BarChart3,
  PenTool,
  Cloud,
};

export function LandingPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchTarget, setSearchTarget] = useState<'jobs' | 'talent'>('talent');
  const navigate = useNavigate();

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = encodeURIComponent(searchQuery.trim());
    navigate(searchTarget === 'jobs' ? `/jobs?q=${q}` : `/talent?q=${q}`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <PublicNavbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-border bg-gradient-to-b from-primary/5 via-background to-background py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-3xl text-center">
              <Badge variant="trust" className="mb-4 px-3 py-1 text-xs">
                <ShieldCheck className="h-3.5 w-3.5" /> Milestone Escrow &amp; Real-Time Delivery
              </Badge>
              <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl leading-[1.1]">
                Hire vetted freelance talent.{' '}
                <span className="text-primary">Ship projects with confidence.</span>
              </h1>
              <p className="mt-5 text-base sm:text-lg text-muted-foreground leading-relaxed">
                FlexWrk connects product teams with top engineers, designers, and AI specialists
                through structured milestone contracts, live workspace chat, and protected escrow
                payouts.
              </p>

              {/* Unified Search Bar */}
              <form
                onSubmit={handleSearch}
                className="mx-auto mt-8 flex max-w-2xl flex-col gap-2 rounded-2xl border border-border bg-card p-2 shadow-lg sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-2 px-3 flex-1">
                  <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      searchTarget === 'talent'
                        ? 'Search React, PostgreSQL, UI/UX, AI engineers...'
                        : 'Search open projects (e.g. SaaS dashboard, Figma)...'
                    }
                    className="w-full bg-transparent py-2 text-sm outline-none placeholder:text-muted-foreground"
                  />
                </div>
                <div className="flex items-center gap-1.5 px-1">
                  <select
                    value={searchTarget}
                    onChange={(e) => setSearchTarget(e.target.value as 'jobs' | 'talent')}
                    className="h-10 rounded-xl border border-border bg-muted px-3 text-xs font-semibold outline-none"
                  >
                    <option value="talent">Talent</option>
                    <option value="jobs">Jobs</option>
                  </select>
                  <Button type="submit" size="default" className="rounded-xl">
                    Search
                  </Button>
                </div>
              </form>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <Link to="/auth?mode=signup&role=client">
                  <Button size="lg">
                    Hire a Freelancer <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/auth?mode=signup&role=freelancer">
                  <Button size="lg" variant="outline">
                    Earn as a Freelancer
                  </Button>
                </Link>
              </div>
            </div>

            {/* Trust Stats */}
            <div className="mx-auto mt-14 grid max-w-4xl grid-cols-2 gap-4 sm:grid-cols-4">
              {[
                { label: 'Milestone Escrow', value: '100% Protected' },
                { label: 'Avg. First Proposal', value: '< 2 Hours' },
                { label: 'Verified Specialists', value: '5,600+' },
                { label: 'Platform Fee', value: '5% Flat' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-border bg-card/80 px-4 py-4 text-center shadow-sm"
                >
                  <p className="font-mono text-lg font-bold text-foreground">{stat.value}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Real Freelance Categories */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                Explore Specialized Categories
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Every category is tailored to modern digital product and engineering teams.
              </p>
            </div>
            <Link to="/talent" className="text-sm font-semibold text-primary hover:underline">
              View all specialists →
            </Link>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FREELANCE_CATEGORIES.map((cat) => {
              const Icon = CATEGORY_ICONS[cat.iconName] || Code2;
              return (
                <Link
                  key={cat.id}
                  to={`/jobs?category=${encodeURIComponent(cat.id)}`}
                  className="group rounded-2xl border border-border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold">{cat.name}</h3>
                  <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{cat.shortDesc}</p>
                  <p className="mt-3 font-mono text-xs font-semibold text-trust">{cat.talentCount}</p>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Featured Open Jobs */}
        <section className="border-y border-border bg-muted/30 py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                  Active Marketplace Projects
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Browse scoped opportunities with clear budgets and milestone expectations.
                </p>
              </div>
              <Link to="/jobs" className="text-sm font-semibold text-primary hover:underline">
                Browse all open jobs →
              </Link>
            </div>

            <div className="mt-8 grid gap-5 md:grid-cols-2">
              {DEMO_JOBS.map((job) => (
                <Card key={job.id} className="hover:border-primary/40 transition-colors">
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <Badge variant="secondary">{job.category}</Badge>
                      <span className="font-mono text-xs text-muted-foreground">
                        {formatRelativeTime(job.created_at)}
                      </span>
                    </div>
                    <h3 className="mt-3 text-base font-bold leading-snug">{job.title}</h3>
                    <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">
                      {job.description}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {job.skills_required.slice(0, 4).map((skill) => (
                        <Badge key={skill} variant="outline">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs">
                      <span className="font-mono font-bold text-foreground">
                        {formatCurrency(job.budget_min)} – {formatCurrency(job.budget_max)}
                        {job.budget_type === 'hourly' ? '/hr' : ' fixed'}
                      </span>
                      <Link to="/jobs" className="font-semibold text-primary hover:underline">
                        View &amp; Apply →
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Featured Talent */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                Top-Rated Freelance Talent
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Inspect verified ratings, hourly rates, and real deliverables before hiring.
              </p>
            </div>
            <Link to="/talent" className="text-sm font-semibold text-primary hover:underline">
              Explore talent directory →
            </Link>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {DEMO_TALENT.map((person) => (
              <Card key={person.id} className="flex flex-col justify-between">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between gap-2">
                    <Avatar name={person.full_name} size="lg" online={person.freelancer_profiles.availability === 'available'} />
                    <StatusBadge status={person.freelancer_profiles.availability} />
                  </div>
                  <h3 className="mt-3 text-base font-bold">{person.full_name}</h3>
                  <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                    {person.headline}
                  </p>
                  <div className="mt-3">
                    <RatingStars
                      rating={person.freelancer_profiles.rating_avg}
                      count={person.freelancer_profiles.rating_count}
                    />
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1">
                    {person.freelancer_profiles.skills.slice(0, 3).map((s) => (
                      <Badge key={s} variant="outline" className="text-[11px]">
                        {s}
                      </Badge>
                    ))}
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs">
                    <span className="font-mono font-bold">
                      {formatCurrency(person.freelancer_profiles.hourly_rate)}/hr
                    </span>
                    <Link to={`/talent/${person.id}`} className="font-semibold text-primary hover:underline">
                      Profile →
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* How Escrow Works */}
        <section id="how-it-works" className="border-t border-border bg-card py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                Built for Trust from Proposal to Payout
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                No scattered spreadsheets or risky upfront transfers. Every contract runs on
                transparent milestones.
              </p>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {[
                {
                  icon: Zap,
                  title: '1. Scope & Compare Proposals',
                  desc: 'Post fixed or hourly projects with clear skills and compare freelancer bids, timelines, and portfolios side-by-side.',
                },
                {
                  icon: Lock,
                  title: '2. Fund Milestone Escrow',
                  desc: 'Clients lock milestone funds safely in escrow before work starts, giving freelancers guaranteed payout security.',
                },
                {
                  icon: CheckCircle2,
                  title: '3. Review Deliverables & Release',
                  desc: 'Freelancers upload files in the contract workspace; clients approve or request revisions before releasing funds.',
                },
              ].map((step) => (
                <div key={step.title} className="rounded-2xl border border-border bg-background p-6">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-trust/15 text-trust">
                    <step.icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold">{step.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
