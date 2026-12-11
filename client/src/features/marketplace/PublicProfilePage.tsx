import { useEffect, useState } from 'react';
import { ExternalLink, FolderKanban, MapPin, MessageSquare } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { PublicFooter } from '@/components/layout/PublicFooter';
import { PublicNavbar } from '@/components/layout/PublicNavbar';
import { Avatar } from '@/components/shared/Avatar';
import { EmptyState } from '@/components/shared/EmptyState';
import { RatingStars } from '@/components/shared/RatingStars';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { DEMO_TALENT } from '@/lib/demoData';
import { formatCurrency, formatRelativeTime } from '@/lib/format';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';
import type { FreelancerCardData, PortfolioItem, Review } from '@/types';

export function PublicProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, profile: viewerProfile } = useAuthStore();

  const [freelancer, setFreelancer] = useState<FreelancerCardData | null>(null);
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      const demoMatch = DEMO_TALENT.find((t) => t.id === id);
      if (!isSupabaseConfigured || id?.startsWith('demo-')) {
        if (active) {
          setFreelancer(demoMatch || DEMO_TALENT[0]);
          setPortfolio([
            {
              id: 'demo-port-1',
              freelancer_id: id || 'demo-fl-1',
              title: 'Multi-Tenant SaaS Billing & Analytics Platform',
              description:
                'Architected a real-time analytics console with PostgreSQL RLS, Stripe subscriptions, and interactive usage charts.',
              category: 'Web & Full-Stack Dev',
              tech_stack: ['React', 'TypeScript', 'PostgreSQL', 'Tailwind CSS'],
              cover_image_url: '',
              live_url: 'https://vercel.com',
              repo_url: 'https://github.com',
              created_at: new Date().toISOString(),
            },
          ]);
          setReviews([
            {
              id: 'demo-rev-1',
              contract_id: 'demo-c-1',
              reviewer_id: 'demo-cl-1',
              reviewee_id: id || 'demo-fl-1',
              rating: 5,
              comment:
                'Delivered every milestone ahead of schedule with spotless TypeScript code and clear communication.',
              created_at: new Date(Date.now() - 86400 * 1000 * 5).toISOString(),
              reviewer: { id: 'demo-cl-1', full_name: 'Arjun Mehta', avatar_url: '', headline: 'Founder, MetricPulse' },
            },
          ]);
          setLoading(false);
        }
        return;
      }

      const [{ data: person }, { data: port }, { data: revs }] = await Promise.all([
        supabase.from('profiles').select('*, freelancer_profiles!inner(*)').eq('id', id).single(),
        supabase.from('portfolio_items').select('*').eq('freelancer_id', id).order('created_at', { ascending: false }),
        supabase
          .from('reviews')
          .select('*, reviewer:profiles!reviews_reviewer_id_fkey(id, full_name, avatar_url, headline)')
          .eq('reviewee_id', id)
          .order('created_at', { ascending: false }),
      ]);

      if (active) {
        setFreelancer((person as unknown as FreelancerCardData) || null);
        setPortfolio((port as PortfolioItem[]) || []);
        setReviews((revs as unknown as Review[]) || []);
        setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id]);

  const handleStartChat = async () => {
    if (!user) {
      navigate('/auth');
      return;
    }
    if (!freelancer || freelancer.id.startsWith('demo-')) {
      toast.info('This is a demo profile. Create or select a live user to message.');
      return;
    }
    if (viewerProfile?.role !== 'client') {
      toast.info('Only clients initiate direct hiring threads with freelancers.');
      return;
    }

    const { data: existing } = await supabase
      .from('conversations')
      .select('id')
      .eq('client_id', user.id)
      .eq('freelancer_id', freelancer.id)
      .is('job_id', null)
      .maybeSingle();

    if (existing) {
      navigate(`/messages?chat=${existing.id}`);
      return;
    }

    const { data: created, error } = await supabase
      .from('conversations')
      .insert({
        client_id: user.id,
        freelancer_id: freelancer.id,
        last_message_preview: 'Started a direct inquiry',
      })
      .select('id')
      .single();

    if (error) {
      toast.error(error.message);
      return;
    }
    navigate(`/messages?chat=${created.id}`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <PublicNavbar />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6">
        {loading ? (
          <div className="space-y-4">
            <Skeleton className="h-44 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        ) : !freelancer ? (
          <EmptyState title="Freelancer not found" description="This profile may not exist or is no longer public." />
        ) : (
          <div className="space-y-6">
            <Card>
              <CardContent className="p-6">
                <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-4">
                    <Avatar
                      src={freelancer.avatar_url}
                      name={freelancer.full_name}
                      size="xl"
                      online={freelancer.freelancer_profiles.availability === 'available'}
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h1 className="text-2xl font-extrabold">{freelancer.full_name}</h1>
                        <StatusBadge status={freelancer.freelancer_profiles.availability} />
                      </div>
                      <p className="mt-1 text-sm font-medium text-muted-foreground">
                        {freelancer.headline}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                        <RatingStars
                          rating={freelancer.freelancer_profiles.rating_avg}
                          count={freelancer.freelancer_profiles.rating_count}
                          size="md"
                        />
                        {freelancer.location && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" /> {freelancer.location}
                          </span>
                        )}
                        <span>{freelancer.freelancer_profiles.completed_jobs} completed contracts</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-start gap-2 sm:items-end">
                    <p className="font-mono text-2xl font-extrabold">
                      {formatCurrency(freelancer.freelancer_profiles.hourly_rate)}
                      <span className="text-sm font-normal text-muted-foreground">/hr</span>
                    </p>
                    <Button onClick={handleStartChat}>
                      <MessageSquare className="h-4 w-4" /> Message &amp; Invite
                    </Button>
                  </div>
                </div>

                <div className="mt-6 border-t border-border pt-5">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    About
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed">{freelancer.bio}</p>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {freelancer.freelancer_profiles.skills.map((skill) => (
                      <Badge key={skill}>{skill}</Badge>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Portfolio */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FolderKanban className="h-5 w-5 text-primary" /> Portfolio Case Studies
                </CardTitle>
              </CardHeader>
              <CardContent>
                {portfolio.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No portfolio items published yet.</p>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {portfolio.map((item) => (
                      <div key={item.id} className="rounded-xl border border-border bg-muted/20 p-4">
                        {item.cover_image_url && (
                          <img
                            src={item.cover_image_url}
                            alt={item.title}
                            className="mb-3 h-40 w-full rounded-lg object-cover"
                          />
                        )}
                        <h3 className="font-bold">{item.title}</h3>
                        <p className="mt-1 text-xs text-muted-foreground">{item.description}</p>
                        <div className="mt-3 flex flex-wrap gap-1">
                          {item.tech_stack.map((t) => (
                            <Badge key={t} variant="outline" className="text-[11px]">
                              {t}
                            </Badge>
                          ))}
                        </div>
                        {(item.live_url || item.repo_url) && (
                          <div className="mt-3 flex gap-3 text-xs font-semibold text-primary">
                            {item.live_url && (
                              <a href={item.live_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:underline">
                                Live Demo <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                            {item.repo_url && (
                              <a href={item.repo_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:underline">
                                Repository <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Verified Reviews */}
            <Card>
              <CardHeader>
                <CardTitle>Verified Client Reviews</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {reviews.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No reviews yet.</p>
                ) : (
                  reviews.map((rev) => (
                    <div key={rev.id} className="rounded-xl border border-border p-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <Avatar src={rev.reviewer?.avatar_url} name={rev.reviewer?.full_name} size="sm" />
                          <div>
                            <p className="text-sm font-bold">{rev.reviewer?.full_name || 'Verified Client'}</p>
                            <p className="text-xs text-muted-foreground">{rev.reviewer?.headline}</p>
                          </div>
                        </div>
                        <span className="text-xs text-muted-foreground">
                          {formatRelativeTime(rev.created_at)}
                        </span>
                      </div>
                      <div className="mt-2">
                        <RatingStars rating={rev.rating} />
                      </div>
                      <p className="mt-2 text-sm text-muted-foreground">{rev.comment}</p>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </main>

      <PublicFooter />
    </div>
  );
}
