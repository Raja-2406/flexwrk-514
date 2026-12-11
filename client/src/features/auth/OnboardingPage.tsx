import { useEffect, useState, type FormEvent } from 'react';
import { Briefcase, Code2, Loader2, ShieldCheck } from 'lucide-react';
import { Navigate, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { SkillTagInput } from '@/components/shared/SkillTagInput';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { FREELANCE_CATEGORIES } from '@/lib/constants';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';
import type { ExperienceLevel, UserRole } from '@/types';

export function OnboardingPage() {
  const { user, profile, freelancerProfile, clientProfile, loading, refreshProfile } = useAuthStore();
  const navigate = useNavigate();

  const [role, setRole] = useState<UserRole>(profile?.role || 'freelancer');
  const [fullName, setFullName] = useState(profile?.full_name || user?.user_metadata?.full_name || '');
  const [headline, setHeadline] = useState(profile?.headline || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [location, setLocation] = useState(profile?.location || '');

  // Freelancer fields
  const [hourlyRate, setHourlyRate] = useState(String(freelancerProfile?.hourly_rate || 45));
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>(
    freelancerProfile?.experience_level || 'intermediate',
  );
  const [skills, setSkills] = useState<string[]>(freelancerProfile?.skills || ['React', 'TypeScript']);
  const [selectedCategory, setSelectedCategory] = useState(
    freelancerProfile?.categories?.[0] || FREELANCE_CATEGORIES[0].id,
  );

  // Client fields
  const [companyName, setCompanyName] = useState(clientProfile?.company_name || '');
  const [industry, setIndustry] = useState(clientProfile?.industry || '');
  const [website, setWebsite] = useState(clientProfile?.website || '');

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile?.role) setRole(profile.role);
    const nameFromAuth = profile?.full_name || user?.user_metadata?.full_name || user?.user_metadata?.name;
    if (nameFromAuth && !fullName) setFullName(nameFromAuth);
  }, [profile, user, fullName]);

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 px-4 py-16">
        <Skeleton className="h-10 w-64 mx-auto" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!user) return <Navigate to="/auth" replace />;
  if (profile?.onboarding_completed) {
    return <Navigate to={profile.role === 'client' ? '/client' : '/freelancer'} replace />;
  }

  const handleComplete = async (e: FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured) return;

    setSaving(true);
    try {
      const { error: pErr } = await supabase.from('profiles').upsert({
        id: user.id,
        role,
        full_name: fullName.trim(),
        email: user.email || '',
        headline: headline.trim(),
        bio: bio.trim(),
        location: location.trim(),
        onboarding_completed: true,
      });
      if (pErr) throw pErr;

      if (role === 'freelancer') {
        const { error: flErr } = await supabase.from('freelancer_profiles').upsert({
          user_id: user.id,
          hourly_rate: Number(hourlyRate) || 40,
          experience_level: experienceLevel,
          skills,
          categories: [selectedCategory],
        });
        if (flErr) throw flErr;
      } else {
        const { error: clErr } = await supabase.from('client_profiles').upsert({
          user_id: user.id,
          company_name: companyName.trim(),
          industry: industry.trim(),
          website: website.trim(),
        });
        if (clErr) throw clErr;
      }

      await refreshProfile();
      toast.success('Profile ready! Welcome to your FlexWrk workspace.');
      navigate(role === 'client' ? '/client' : '/freelancer');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save onboarding profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-background px-4 py-12">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center justify-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <span className="text-xl font-extrabold">Complete Your FlexWrk Profile</span>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Tell us how you will use FlexWrk</CardTitle>
            <CardDescription>
              This powers marketplace search, client trust badges, and job matching.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleComplete} className="space-y-5">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole('freelancer')}
                  className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition-all ${
                    role === 'freelancer'
                      ? 'border-primary bg-primary/5 ring-1 ring-primary'
                      : 'border-border'
                  }`}
                >
                  <Code2 className="h-5 w-5 text-primary" />
                  <div>
                    <p className="text-sm font-bold">Freelancer</p>
                    <p className="text-xs text-muted-foreground">Deliver projects &amp; earn</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setRole('client')}
                  className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition-all ${
                    role === 'client'
                      ? 'border-primary bg-primary/5 ring-1 ring-primary'
                      : 'border-border'
                  }`}
                >
                  <Briefcase className="h-5 w-5 text-trust" />
                  <div>
                    <p className="text-sm font-bold">Client</p>
                    <p className="text-xs text-muted-foreground">Post jobs &amp; hire pros</p>
                  </div>
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold">Full Name</label>
                  <Input required value={fullName} onChange={(e) => setFullName(e.target.value)} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Location</label>
                  <Input
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Bengaluru, IN"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  {role === 'freelancer' ? 'Professional Headline' : 'Your Role / Title'}
                </label>
                <Input
                  required
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder={
                    role === 'freelancer'
                      ? 'e.g. Full-Stack React & PostgreSQL Engineer'
                      : 'e.g. Founder & Product Lead'
                  }
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">Bio / Overview</label>
                <Textarea
                  required
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Share your experience, focus areas, or what your team builds..."
                />
              </div>

              {role === 'freelancer' ? (
                <div className="space-y-4 rounded-xl border border-border bg-muted/30 p-4">
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Primary Category</label>
                      <select
                        value={selectedCategory}
                        onChange={(e) => setSelectedCategory(e.target.value)}
                        className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                      >
                        {FREELANCE_CATEGORIES.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Hourly Rate (USD)</label>
                      <Input
                        type="number"
                        min={5}
                        max={500}
                        value={hourlyRate}
                        onChange={(e) => setHourlyRate(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Experience</label>
                      <select
                        value={experienceLevel}
                        onChange={(e) => setExperienceLevel(e.target.value as ExperienceLevel)}
                        className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                      >
                        <option value="entry">Entry Level</option>
                        <option value="intermediate">Intermediate</option>
                        <option value="expert">Senior / Expert</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold">Core Skills</label>
                    <SkillTagInput value={skills} onChange={setSkills} />
                  </div>
                </div>
              ) : (
                <div className="grid gap-4 rounded-xl border border-border bg-muted/30 p-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Company Name</label>
                    <Input
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="e.g. Acme Studio"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Industry</label>
                    <Input
                      value={industry}
                      onChange={(e) => setIndustry(e.target.value)}
                      placeholder="e.g. SaaS / Fintech"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Website</label>
                    <Input
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                      placeholder="https://..."
                    />
                  </div>
                </div>
              )}

              <Button type="submit" size="lg" className="w-full" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save &amp; Enter Workspace
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
