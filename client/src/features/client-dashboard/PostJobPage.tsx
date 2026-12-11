import { useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { SkillTagInput } from '@/components/shared/SkillTagInput';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { DURATION_OPTIONS, EXPERIENCE_LABELS, FREELANCE_CATEGORIES } from '@/lib/constants';
import { formatCurrency } from '@/lib/format';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';
import type { BudgetType, ExperienceLevel } from '@/types';

export function PostJobPage() {
  const { user } = useAuthStore();
  const navigate = useNavigate();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(FREELANCE_CATEGORIES[0].id);
  const [description, setDescription] = useState('');
  const [skills, setSkills] = useState<string[]>(['React', 'TypeScript']);
  const [budgetType, setBudgetType] = useState<BudgetType>('fixed');
  const [budgetMin, setBudgetMin] = useState('500');
  const [budgetMax, setBudgetMax] = useState('1500');
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>('intermediate');
  const [durationEstimate, setDurationEstimate] = useState(DURATION_OPTIONS[1]);
  const [publishing, setPublishing] = useState(false);

  const handlePublish = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !isSupabaseConfigured) {
      toast.error('Please sign in with Supabase configured to publish jobs.');
      return;
    }

    setPublishing(true);
    try {
      const { error } = await supabase.from('jobs').insert({
        client_id: user.id,
        title: title.trim(),
        category,
        description: description.trim(),
        skills_required: skills,
        budget_type: budgetType,
        budget_min: Number(budgetMin) || 100,
        budget_max: Number(budgetMax) || Number(budgetMin) || 100,
        experience_level: experienceLevel,
        duration_estimate: durationEstimate,
        status: 'open',
      });
      if (error) throw error;
      toast.success('Job published to the FlexWrk marketplace!');
      navigate('/client/jobs');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to publish job.');
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Post a New Project</h1>
        <p className="text-sm text-muted-foreground">
          Define clear deliverables and budget expectations to attract high-signal proposals.
        </p>
      </div>

      {/* Stepper */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { num: 1, label: 'Scope & Category' },
          { num: 2, label: 'Skills & Budget' },
          { num: 3, label: 'Review & Publish' },
        ].map((item) => (
          <div
            key={item.num}
            className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition-colors ${
              step === item.num
                ? 'border-primary bg-primary/10 text-primary'
                : step > item.num
                  ? 'border-trust/40 bg-trust/10 text-trust'
                  : 'border-border bg-card text-muted-foreground'
            }`}
          >
            {item.num}. {item.label}
          </div>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            {step === 1 && 'Step 1: Describe the Project'}
            {step === 2 && 'Step 2: Skills, Budget & Timeline'}
            {step === 3 && 'Step 3: Review Your Listing'}
          </CardTitle>
          <CardDescription>
            {step === 1 && 'Write a specific title and project brief.'}
            {step === 2 && 'Set realistic ranges so qualified specialists apply quickly.'}
            {step === 3 && 'Double-check before making this visible on the public job feed.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePublish} className="space-y-5">
            {step === 1 && (
              <>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Project Title</label>
                  <Input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Build Stripe Milestone Billing Dashboard in React & PostgreSQL"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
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
                  <label className="mb-1 block text-xs font-semibold">Detailed Brief</label>
                  <Textarea
                    required
                    rows={6}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Outline goals, deliverables, tech stack, and acceptance criteria..."
                  />
                </div>
                <div className="flex justify-end">
                  <Button
                    type="button"
                    disabled={!title.trim() || !description.trim()}
                    onClick={() => setStep(2)}
                  >
                    Next: Skills &amp; Budget <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold">Required Skills</label>
                  <SkillTagInput value={skills} onChange={setSkills} />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Engagement Type</label>
                    <select
                      value={budgetType}
                      onChange={(e) => setBudgetType(e.target.value as BudgetType)}
                      className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                    >
                      <option value="fixed">Fixed-Price Milestone Project</option>
                      <option value="hourly">Hourly Engagement</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Experience Level</label>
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

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold">
                      Min Budget ({budgetType === 'hourly' ? '$/hr' : '$'})
                    </label>
                    <Input
                      type="number"
                      min={10}
                      value={budgetMin}
                      onChange={(e) => setBudgetMin(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">
                      Max Budget ({budgetType === 'hourly' ? '$/hr' : '$'})
                    </label>
                    <Input
                      type="number"
                      min={10}
                      value={budgetMax}
                      onChange={(e) => setBudgetMax(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Estimated Duration</label>
                    <select
                      value={durationEstimate}
                      onChange={(e) => setDurationEstimate(e.target.value)}
                      className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                    >
                      {DURATION_OPTIONS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex justify-between">
                  <Button type="button" variant="outline" onClick={() => setStep(1)}>
                    <ArrowLeft className="h-4 w-4" /> Back
                  </Button>
                  <Button type="button" onClick={() => setStep(3)}>
                    Review Listing <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <div className="space-y-3 rounded-xl border border-border bg-muted/30 p-5">
                  <Badge variant="secondary">{category}</Badge>
                  <h3 className="text-lg font-bold">{title}</h3>
                  <p className="whitespace-pre-line text-sm text-muted-foreground">{description}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {skills.map((s) => (
                      <Badge key={s} variant="outline">
                        {s}
                      </Badge>
                    ))}
                  </div>
                  <div className="border-t border-border pt-3 text-xs font-mono">
                    Budget: {formatCurrency(Number(budgetMin))} – {formatCurrency(Number(budgetMax))}{' '}
                    ({budgetType}) • {EXPERIENCE_LABELS[experienceLevel]} • {durationEstimate}
                  </div>
                </div>

                <div className="flex justify-between">
                  <Button type="button" variant="outline" onClick={() => setStep(2)}>
                    <ArrowLeft className="h-4 w-4" /> Edit Details
                  </Button>
                  <Button type="submit" variant="trust" disabled={publishing}>
                    {publishing ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4" />
                    )}
                    Publish Job Live
                  </Button>
                </div>
              </>
            )}
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
