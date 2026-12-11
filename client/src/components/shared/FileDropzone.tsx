import { useRef, useState } from 'react';
import { FileUp, Loader2, Paperclip, X } from 'lucide-react';
import { toast } from 'sonner';
import { formatFileSize } from '@/lib/format';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';
import type { Attachment } from '@/types';

interface FileDropzoneProps {
  bucket: 'avatars' | 'portfolios' | 'deliverables' | 'chat-attachments';
  attachments: Attachment[];
  onChange: (items: Attachment[]) => void;
  maxFiles?: number;
  maxSizeMb?: number;
  accept?: string;
}

export function FileDropzone({
  bucket,
  attachments,
  onChange,
  maxFiles = 5,
  maxSizeMb = 10,
  accept,
}: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const { user } = useAuthStore();

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    if (!isSupabaseConfigured || !user) {
      toast.error('Connect Supabase & sign in to upload files.');
      return;
    }
    if (attachments.length + files.length > maxFiles) {
      toast.error(`Maximum ${maxFiles} files allowed.`);
      return;
    }

    setUploading(true);
    try {
      const uploaded: Attachment[] = [];
      for (const file of Array.from(files)) {
        if (file.size > maxSizeMb * 1024 * 1024) {
          toast.error(`${file.name} exceeds ${maxSizeMb}MB limit.`);
          continue;
        }
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const path = `${user.id}/${Date.now()}-${safeName}`;
        const { error } = await supabase.storage.from(bucket).upload(path, file, {
          upsert: false,
        });
        if (error) throw error;

        let url = '';
        if (bucket === 'avatars' || bucket === 'portfolios') {
          url = supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
        } else {
          const { data: signed } = await supabase.storage
            .from(bucket)
            .createSignedUrl(path, 60 * 60 * 24 * 7);
          url = signed?.signedUrl || '';
        }

        uploaded.push({
          name: file.name,
          url,
          size: file.size,
          type: file.type,
        });
      }
      if (uploaded.length > 0) {
        onChange([...attachments, ...uploaded]);
        toast.success(`Uploaded ${uploaded.length} file(s).`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2.5">
      <div
        onClick={() => !uploading && inputRef.current?.click()}
        className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/40 px-4 py-5 text-center hover:border-primary/60 hover:bg-muted/70 transition-colors"
      >
        {uploading ? (
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        ) : (
          <FileUp className="h-6 w-6 text-muted-foreground" />
        )}
        <p className="mt-2 text-xs font-medium">
          {uploading ? 'Uploading...' : `Click to attach files (max ${maxFiles} files, ${maxSizeMb}MB each)`}
        </p>
        <input
          ref={inputRef}
          type="file"
          multiple={maxFiles > 1}
          accept={accept}
          onChange={(e) => handleFiles(e.target.files)}
          className="hidden"
        />
      </div>

      {attachments.length > 0 && (
        <ul className="space-y-1.5">
          {attachments.map((file, idx) => (
            <li
              key={`${file.name}-${idx}`}
              className="flex items-center justify-between rounded-lg border border-border bg-background px-3 py-2 text-xs"
            >
              <a
                href={file.url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 truncate font-medium hover:text-primary"
              >
                <Paperclip className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <span className="truncate">{file.name}</span>
                {file.size && (
                  <span className="text-muted-foreground">({formatFileSize(file.size)})</span>
                )}
              </a>
              <button
                type="button"
                onClick={() => onChange(attachments.filter((_, i) => i !== idx))}
                className="text-muted-foreground hover:text-destructive"
                aria-label="Remove attachment"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
