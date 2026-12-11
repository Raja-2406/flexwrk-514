import { useEffect, useState, type FormEvent } from 'react';
import { ExternalLink, FolderPlus, Loader2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { EmptyState } from '@/components/shared/EmptyState';
import { FileDropzone } from '@/components/shared/FileDropzone';
import { SkillTagInput } from '@/components/shared/SkillTagInput';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { FREELANCE_CATEGORIES } from '@/lib/constants';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';
import type { Attachment, PortfolioItem } from '@/types';

export function PortfolioManagerPage() {
  const { user } = useAuthStore();
  const [items, setItems] = useState<PortfolioItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(FREELANCE_CATEGORIES[0].id);
  const [description, setDescription] = useState('');
  const [techStack, setTechStack] = useState<string[]>(['React', 'PostgreSQL']);
  const [liveUrl, setLiveUrl] = useState('');
  const [repoUrl, setRepoUrl] = useState('');
  const [coverAttachments, setCoverAttachments] = useState<Attachment[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user || !isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    supabase
      .from('portfolio_items')
      .select('*')
      .eq('freelancer_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setItems((data as PortfolioItem[]) || []);
        setLoading(false);
      });
  }, [user]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !isSupabaseConfigured) return;

    setSaving(true);
    try {
      const { data, error } = await supabase
        .from('portfolio_items')
        .insert({
          freelancer_id: user.id,
          title: title.trim(),
          category,
          description: description.trim(),
          tech_stack: techStack,
          cover_image_url: coverAttachments[0]?.url || '',
          live_url: liveUrl.trim(),
          repo_url: repoUrl.trim(),
        })
        .select()
        .single();

      if (error) throw error;
      setItems((prev) => [data as PortfolioItem, ...prev]);
      toast.success('Portfolio case study added.');
      setModalOpen(false);
      setTitle('');
      setDescription('');
      setLiveUrl('');
      setRepoUrl('');
      setCoverAttachments([]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save portfolio item.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('portfolio_items').delete().eq('id', id);
    if (error) {
      toast.error(error.message);
      return;
    }
    setItems((prev) => prev.filter((item) => item.id !== id));
    toast.success('Portfolio item removed.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Portfolio Case Studies</h1>
          <p className="text-sm text-muted-foreground">
            Showcase real shipped products on your public profile to win more contracts.
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <FolderPlus className="h-4 w-4" /> Add Case Study
        </Button>
      </div>

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : items.length === 0 ? (
        <EmptyState
          title="No portfolio projects yet"
          description="Add screenshots, tech stack tags, and live links so clients can inspect your craft."
          action={<Button onClick={() => setModalOpen(true)}>Add First Project</Button>}
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <Card key={item.id} className="overflow-hidden flex flex-col justify-between">
              <div>
                {item.cover_image_url && (
                  <img
                    src={item.cover_image_url}
                    alt={item.title}
                    className="h-44 w-full object-cover border-b border-border"
                  />
                )}
                <CardContent className="p-5 space-y-2.5">
                  <Badge variant="secondary">{item.category}</Badge>
                  <h3 className="font-bold">{item.title}</h3>
                  <p className="text-xs text-muted-foreground line-clamp-3">{item.description}</p>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {item.tech_stack.map((t) => (
                      <Badge key={t} variant="outline" className="text-[11px]">
                        {t}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </div>
              <div className="flex items-center justify-between border-t border-border px-5 py-3 text-xs">
                <div className="flex gap-3 font-semibold text-primary">
                  {item.live_url && (
                    <a href={item.live_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:underline">
                      Demo <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {item.repo_url && (
                    <a href={item.repo_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:underline">
                      Code <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  className="text-muted-foreground hover:text-destructive"
                  aria-label="Delete project"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Portfolio Case Study"
        maxWidth="xl"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">Project Title</label>
              <Input required value={title} onChange={(e) => setTitle(e.target.value)} />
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
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Description &amp; Impact</label>
            <Textarea required value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold">Tech Stack</label>
            <SkillTagInput value={techStack} onChange={setTechStack} />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold">Cover Screenshot (Optional)</label>
            <FileDropzone
              bucket="portfolios"
              attachments={coverAttachments}
              onChange={setCoverAttachments}
              maxFiles={1}
              accept="image/*"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">Live URL</label>
              <Input value={liveUrl} onChange={(e) => setLiveUrl(e.target.value)} placeholder="https://..." />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">GitHub / Repo URL</label>
              <Input value={repoUrl} onChange={(e) => setRepoUrl(e.target.value)} placeholder="https://github.com/..." />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save Project
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
