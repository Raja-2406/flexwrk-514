import { useEffect, useMemo, useState } from 'react';
import { MapPin, Search } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { PublicFooter } from '@/components/layout/PublicFooter';
import { PublicNavbar } from '@/components/layout/PublicNavbar';
import { Avatar } from '@/components/shared/Avatar';
import { EmptyState } from '@/components/shared/EmptyState';
import { RatingStars } from '@/components/shared/RatingStars';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { FREELANCE_CATEGORIES } from '@/lib/constants';
import { DEMO_TALENT } from '@/lib/demoData';
import { formatCurrency } from '@/lib/format';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { FreelancerCardData } from '@/types';

export function BrowseTalentPage() {
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState('all');
  const [availability, setAvailability] = useState('all');
  const [maxRate, setMaxRate] = useState(250);

  const [talent, setTalent] = useState<FreelancerCardData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      if (!isSupabaseConfigured) {
        if (active) {
          setTalent(DEMO_TALENT);
          setLoading(false);
        }
        return;
      }

      const { data } = await supabase
        .from('profiles')
        .select('*, freelancer_profiles!inner(*)')
        .eq('role', 'freelancer')
        .eq('onboarding_completed', true);

      if (active) {
        const rows = (data as unknown as FreelancerCardData[]) || [];
        setTalent(rows.length > 0 ? rows : DEMO_TALENT);
        setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return talent.filter((item) => {
      const fp = item.freelancer_profiles;
      if (!fp) return false;
      if (category !== 'all' && !fp.categories?.includes(category)) return false;
      if (availability !== 'all' && fp.availability !== availability) return false;
      if (Number(fp.hourly_rate) > maxRate) return false;
      if (!q) return true;
      return (
        item.full_name.toLowerCase().includes(q) ||
        item.headline.toLowerCase().includes(q) ||
        fp.skills.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [talent, query, category, availability, maxRate]);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <PublicNavbar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Find Vetted Freelancers</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Compare verified skills, ratings, hourly rates, and portfolio work.
          </p>
        </div>

        <div className="mt-6 grid gap-3 rounded-2xl border border-border bg-card p-4 sm:grid-cols-4">
          <div className="relative sm:col-span-2">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, skill, or role..."
              className="pl-9"
            />
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
          >
            <option value="all">All Categories</option>
            {FREELANCE_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <div className="flex items-center gap-3">
            <select
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              className="h-10 flex-1 rounded-lg border border-input bg-background px-2 text-sm"
            >
              <option value="all">Any Status</option>
              <option value="available">Available</option>
              <option value="busy">Limited</option>
            </select>
            <div className="w-24 text-right">
              <span className="block font-mono text-[11px] font-semibold">≤ ${maxRate}/hr</span>
              <input
                type="range"
                min={15}
                max={250}
                step={5}
                value={maxRate}
                onChange={(e) => setMaxRate(Number(e.target.value))}
                className="w-full accent-primary"
              />
            </div>
          </div>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {loading ? (
            [1, 2, 3].map((i) => <Skeleton key={i} className="h-64 w-full" />)
          ) : filtered.length === 0 ? (
            <div className="sm:col-span-2 lg:col-span-3">
              <EmptyState
                title="No matching freelancers"
                description="Try increasing your hourly rate filter or searching a broader skill."
                action={
                  <Button
                    variant="outline"
                    onClick={() => {
                      setQuery('');
                      setCategory('all');
                      setAvailability('all');
                      setMaxRate(250);
                    }}
                  >
                    Clear Filters
                  </Button>
                }
              />
            </div>
          ) : (
            filtered.map((person) => {
              const fp = person.freelancer_profiles;
              return (
                <Card key={person.id} className="flex flex-col justify-between hover:border-primary/40 transition-colors">
                  <CardContent className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <Avatar
                          src={person.avatar_url}
                          name={person.full_name}
                          size="lg"
                          online={fp.availability === 'available'}
                        />
                        <StatusBadge status={fp.availability} />
                      </div>
                      <h2 className="mt-3 text-lg font-bold">{person.full_name}</h2>
                      <p className="text-xs font-medium text-muted-foreground">{person.headline}</p>
                      <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
                        <RatingStars rating={fp.rating_avg} count={fp.rating_count} />
                        {person.location && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3" /> {person.location}
                          </span>
                        )}
                      </div>
                      <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">{person.bio}</p>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {fp.skills.slice(0, 5).map((skill) => (
                          <Badge key={skill} variant="outline">
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-border pt-3">
                      <div>
                        <span className="font-mono text-base font-bold">
                          {formatCurrency(fp.hourly_rate)}
                        </span>
                        <span className="text-xs text-muted-foreground">/hr</span>
                      </div>
                      <Link to={`/talent/${person.id}`}>
                        <Button size="sm" variant="outline">
                          View Profile
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
