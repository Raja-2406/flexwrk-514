import { useState, type KeyboardEvent } from 'react';
import { Plus, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { POPULAR_SKILLS } from '@/lib/constants';

interface SkillTagInputProps {
  value: string[];
  onChange: (skills: string[]) => void;
  maxSkills?: number;
  placeholder?: string;
}

export function SkillTagInput({
  value,
  onChange,
  maxSkills = 12,
  placeholder = 'Type a skill and press Enter (e.g. React, PostgreSQL)',
}: SkillTagInputProps) {
  const [draft, setDraft] = useState('');

  const addSkill = (raw: string) => {
    const cleaned = raw.trim();
    if (!cleaned) return;
    if (value.some((s) => s.toLowerCase() === cleaned.toLowerCase())) return;
    if (value.length >= maxSkills) return;
    onChange([...value, cleaned]);
    setDraft('');
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addSkill(draft);
    }
  };

  const suggestions = POPULAR_SKILLS.filter(
    (s) => !value.some((v) => v.toLowerCase() === s.toLowerCase()),
  ).slice(0, 8);

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
        />
        <button
          type="button"
          onClick={() => addSkill(draft)}
          className="inline-flex h-10 items-center gap-1 rounded-lg border border-border bg-secondary px-3 text-xs font-semibold hover:bg-secondary/80"
        >
          <Plus className="h-3.5 w-3.5" /> Add
        </button>
      </div>

      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {value.map((skill) => (
            <span
              key={skill}
              className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary"
            >
              {skill}
              <button
                type="button"
                onClick={() => onChange(value.filter((s) => s !== skill))}
                className="rounded-full hover:bg-primary/20 p-0.5"
                aria-label={`Remove ${skill}`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {suggestions.length > 0 && value.length < maxSkills && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-muted-foreground mr-1">Quick add:</span>
          {suggestions.map((skill) => (
            <button
              key={skill}
              type="button"
              onClick={() => addSkill(skill)}
              className="rounded-full border border-border px-2.5 py-0.5 text-muted-foreground hover:border-primary hover:text-primary transition-colors"
            >
              + {skill}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
