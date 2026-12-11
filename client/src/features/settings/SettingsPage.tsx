import { useState, type FormEvent } from 'react';
import { Loader2, Moon, Sun } from 'lucide-react';
import { toast } from 'sonner';
import { FileDropzone } from '@/components/shared/FileDropzone';
import { SkillTagInput } from '@/components/shared/SkillTagInput';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';
import { useThemeStore } from '@/stores/themeStore';
import type { Attachment, AvailabilityStatus } from '@/types';

export function SettingsPage() {
  const { user, profile, freelancerProfile, clientProfile, refreshProfile } = useAuthStore();
  const { theme, setTheme } = useThemeStore();

  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [headline, setHeadline] = useState(profile?.headline || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [location, setLocation] = useState(profile?.location || '');
  const [avatarFiles, setAvatarFiles] = useState<Attachment[]>(
    profile?.avatar_url ? [{ name: 'Current Avatar', url: profile.avatar_url }] : [],
  );

  // Freelancer
  const [hourlyRate, setHourlyRate] = useState(String(freelancerProfile?.hourly_rate || 45));
  const [availability, setAvailability] = useState<AvailabilityStatus>(
    freelancerProfile?.availability || 'available',
  );
  const [skills, setSkills] = useState<string[]>(freelancerProfile?.skills || []);

  // Client
  const [companyName, setCompanyName] = useState(clientProfile?.company_name || '');
  const [industry, setIndustry] = useState(clientProfile?.industry || '');
  const [website, setWebsite] = useState(clientProfile?.website || '');

  const [saving, setSaving] = useState(false);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !isSupabaseConfigured) return;

    setSaving(true);
    try {
      const { error: pErr } = await supabase
        .from('profiles')
        .update({
          full_name: fullName.trim(),
          headline: headline.trim(),
          bio: bio.trim(),
          location: location.trim(),
          avatar_url: avatarFiles[0]?.url || '',
        })
        .eq('id', user.id);
      if (pErr) throw pErr;

      if (profile?.role === 'freelancer') {
        const { error: flErr } = await supabase
          .from('freelancer_profiles')
          .update({
            hourly_rate: Number(hourlyRate) || 40,
            availability,
            skills,
          })
          .eq('user_id', user.id);
        if (flErr) throw flErr;
      } else {
        const { error: clErr } = await supabase
          .from('client_profiles')
          .update({
            company_name: companyName.trim(),
            industry: industry.trim(),
            website: website.trim(),
          })
          .eq('user_id', user.id);
        if (clErr) throw clErr;
      }

      await refreshProfile();
      toast.success('Settings updated!');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Profile &amp; Preferences</h1>
        <p className="text-sm text-muted-foreground">
          Update your public marketplace details and interface appearance.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Appearance</CardTitle>
          <CardDescription>Switch between Crisp Light and Deep Slate Dark themes.</CardDescription>
        </CardHeader>
        <CardContent className="flex gap-3">
          <Button
            type="button"
            variant={theme === 'light' ? 'default' : 'outline'}
            onClick={() => setTheme('light')}
          >
            <Sun className="h-4 w-4" /> Light Mode
          </Button>
          <Button
            type="button"
            variant={theme === 'dark' ? 'default' : 'outline'}
            onClick={() => setTheme('dark')}
          >
            <Moon className="h-4 w-4" /> Dark Mode
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Profile Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold">Full Name</label>
                <Input value={fullName} onChange={(e) => setFullName(e.target.value)} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Location</label>
                <Input value={location} onChange={(e) => setLocation(e.target.value)} />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Headline</label>
              <Input value={headline} onChange={(e) => setHeadline(e.target.value)} />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Bio</label>
              <Textarea rows={4} value={bio} onChange={(e) => setBio(e.target.value)} />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold">Profile Avatar</label>
              <FileDropzone
                bucket="avatars"
                attachments={avatarFiles}
                onChange={setAvatarFiles}
                maxFiles={1}
                accept="image/*"
              />
            </div>

            {profile?.role === 'freelancer' ? (
              <div className="space-y-4 border-t border-border pt-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Hourly Rate ($/hr)</label>
                    <Input
                      type="number"
                      min={5}
                      value={hourlyRate}
                      onChange={(e) => setHourlyRate(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Availability</label>
                    <select
                      value={availability}
                      onChange={(e) => setAvailability(e.target.value as AvailabilityStatus)}
                      className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                    >
                      <option value="available">Available Now</option>
                      <option value="busy">Limited Availability</option>
                      <option value="unavailable">Booked</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold">Skills</label>
                  <SkillTagInput value={skills} onChange={setSkills} />
                </div>
              </div>
            ) : (
              <div className="grid gap-4 border-t border-border pt-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold">Company Name</label>
                  <Input value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Industry</label>
                  <Input value={industry} onChange={(e) => setIndustry(e.target.value)} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Website</label>
                  <Input value={website} onChange={(e) => setWebsite(e.target.value)} />
                </div>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save Changes
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
