import { useEffect, useRef, useState, type FormEvent } from 'react';
import { MessageSquare, Paperclip, Send, Trash2 } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Avatar } from '@/components/shared/Avatar';
import { EmptyState } from '@/components/shared/EmptyState';
import { FileDropzone } from '@/components/shared/FileDropzone';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatRelativeTime } from '@/lib/format';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';
import type { Attachment, ChatMessage, Conversation } from '@/types';

export function ChatWorkspacePage() {
  const { user, profile } = useAuthStore();
  const [searchParams] = useSearchParams();
  const isClient = profile?.role === 'client';

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(searchParams.get('chat'));
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [showDropzone, setShowDropzone] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user || !isSupabaseConfigured) return;
    supabase
      .from('conversations')
      .select(
        '*, client:profiles!conversations_client_id_fkey(id, full_name, avatar_url, headline), freelancer:profiles!conversations_freelancer_id_fkey(id, full_name, avatar_url, headline)',
      )
      .or(`client_id.eq.${user.id},freelancer_id.eq.${user.id}`)
      .order('last_message_at', { ascending: false })
      .then(({ data }) => {
        const rows = (data as unknown as Conversation[]) || [];
        setConversations(rows);
        if (!activeId && rows.length > 0) setActiveId(rows[0].id);
      });
  }, [user, activeId]);

  // Global presence channel
  useEffect(() => {
    if (!user || !isSupabaseConfigured) return;
    const presenceChannel = supabase.channel('flexwrk-presence', {
      config: { presence: { key: user.id } },
    });

    presenceChannel
      .on('presence', { event: 'sync' }, () => {
        const state = presenceChannel.presenceState();
        setOnlineUsers(new Set(Object.keys(state)));
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await presenceChannel.track({ online_at: new Date().toISOString() });
        }
      });

    return () => {
      supabase.removeChannel(presenceChannel);
    };
  }, [user]);

  // Load and subscribe to messages in active conversation
  useEffect(() => {
    if (!activeId || !isSupabaseConfigured) return;

    supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', activeId)
      .order('created_at', { ascending: true })
      .then(({ data }) => {
        setMessages((data as ChatMessage[]) || []);
        setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 80);
      });

    const msgChannel = supabase
      .channel(`chat:${activeId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${activeId}`,
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setMessages((prev) => [...prev, payload.new as ChatMessage]);
            setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
          } else if (payload.eventType === 'UPDATE') {
            setMessages((prev) =>
              prev.map((m) => (m.id === payload.new.id ? (payload.new as ChatMessage) : m)),
            );
          }
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(msgChannel);
    };
  }, [activeId]);

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !activeId || !isSupabaseConfigured) return;
    if (!draft.trim() && attachments.length === 0) return;

    const bodyText = draft.trim();
    const filesToSend = attachments;
    setDraft('');
    setAttachments([]);
    setShowDropzone(false);

    const { error } = await supabase.from('messages').insert({
      conversation_id: activeId,
      sender_id: user.id,
      body: bodyText,
      attachments: filesToSend,
    });

    if (error) {
      toast.error(error.message);
      return;
    }

    await supabase
      .from('conversations')
      .update({
        last_message_preview: bodyText || `Sent ${filesToSend.length} attachment(s)`,
        last_message_at: new Date().toISOString(),
      })
      .eq('id', activeId);
  };

  const handleUnsend = async (msgId: string) => {
    const { error } = await supabase
      .from('messages')
      .update({ deleted_at: new Date().toISOString(), body: '' })
      .eq('id', msgId);
    if (error) toast.error(error.message);
  };

  const activeConv = conversations.find((c) => c.id === activeId);
  const activePartner = activeConv
    ? isClient
      ? activeConv.freelancer
      : activeConv.client
    : null;

  return (
    <div className="grid h-[calc(100vh-9.5rem)] overflow-hidden rounded-2xl border border-border bg-card lg:grid-cols-12">
      {/* Left Conversation List */}
      <div className="border-b border-border overflow-y-auto lg:col-span-4 lg:border-b-0 lg:border-r">
        <div className="border-b border-border px-4 py-3">
          <h1 className="text-base font-extrabold">Messages</h1>
        </div>
        {conversations.length === 0 ? (
          <div className="p-6 text-center text-xs text-muted-foreground">
            No active threads yet. Message a candidate or client from a job or profile.
          </div>
        ) : (
          <div className="divide-y divide-border">
            {conversations.map((conv) => {
              const partner = isClient ? conv.freelancer : conv.client;
              const isOnline = partner ? onlineUsers.has(partner.id) : false;
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => setActiveId(conv.id)}
                  className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-accent/50 ${
                    activeId === conv.id ? 'bg-primary/10' : ''
                  }`}
                >
                  <Avatar
                    src={partner?.avatar_url}
                    name={partner?.full_name}
                    size="md"
                    online={isOnline}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-bold">{partner?.full_name || 'User'}</p>
                      <span className="shrink-0 text-[10px] text-muted-foreground">
                        {formatRelativeTime(conv.last_message_at)}
                      </span>
                    </div>
                    <p className="truncate text-xs text-muted-foreground">
                      {conv.last_message_preview || 'Start chatting...'}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Right Chat Thread */}
      <div className="flex flex-col overflow-hidden lg:col-span-8">
        {!activeConv ? (
          <div className="flex flex-1 items-center justify-center p-6">
            <EmptyState
              icon={<MessageSquare className="h-6 w-6" />}
              title="Select a conversation"
              description="Real-time messaging and file sharing appear here."
            />
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3 border-b border-border px-5 py-3">
              <Avatar
                src={activePartner?.avatar_url}
                name={activePartner?.full_name}
                size="sm"
                online={activePartner ? onlineUsers.has(activePartner.id) : false}
              />
              <div>
                <p className="text-sm font-bold">{activePartner?.full_name}</p>
                <p className="text-xs text-muted-foreground">
                  {activePartner && onlineUsers.has(activePartner.id) ? 'Online now' : activePartner?.headline || 'Offline'}
                </p>
              </div>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {messages.map((msg) => {
                const isMine = msg.sender_id === user?.id;
                const isDeleted = Boolean(msg.deleted_at);
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`group relative max-w-[78%] rounded-2xl px-4 py-2.5 text-sm ${
                        isDeleted
                          ? 'border border-dashed border-border bg-muted/40 italic text-muted-foreground'
                          : isMine
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted text-foreground'
                      }`}
                    >
                      {isDeleted ? (
                        <span>Message unsent</span>
                      ) : (
                        <>
                          {msg.body && <p className="whitespace-pre-line">{msg.body}</p>}
                          {Array.isArray(msg.attachments) && msg.attachments.length > 0 && (
                            <div className="mt-2 space-y-1">
                              {msg.attachments.map((att, i) => (
                                <a
                                  key={i}
                                  href={att.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="flex items-center gap-1.5 rounded-lg bg-background/20 px-2.5 py-1 text-xs underline"
                                >
                                  <Paperclip className="h-3 w-3" /> {att.name}
                                </a>
                              ))}
                            </div>
                          )}
                          {isMine && (
                            <button
                              type="button"
                              onClick={() => handleUnsend(msg.id)}
                              className="absolute -left-7 top-2 hidden rounded p-1 text-muted-foreground hover:text-destructive group-hover:block"
                              aria-label="Unsend message"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                    <span className="mt-1 px-1 text-[10px] text-muted-foreground">
                      {formatRelativeTime(msg.created_at)}
                    </span>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>

            {showDropzone && (
              <div className="border-t border-border bg-muted/30 p-3">
                <FileDropzone
                  bucket="chat-attachments"
                  attachments={attachments}
                  onChange={setAttachments}
                  maxFiles={3}
                />
              </div>
            )}

            <form onSubmit={handleSend} className="flex items-center gap-2 border-t border-border p-3">
              <button
                type="button"
                onClick={() => setShowDropzone((v) => !v)}
                className={`rounded-lg border p-2.5 transition-colors ${
                  showDropzone ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground'
                }`}
                aria-label="Attach files"
              >
                <Paperclip className="h-4 w-4" />
              </button>
              <Input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Write a message..."
                className="flex-1"
              />
              <Button type="submit">
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
