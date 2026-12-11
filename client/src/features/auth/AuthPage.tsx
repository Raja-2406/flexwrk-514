import { useState, type FormEvent } from 'react';
import { Briefcase, Code2, Loader2, ShieldCheck } from 'lucide-react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';
import type { UserRole } from '@/types';

export function AuthPage() {
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'signup' ? 'signup' : 'signin';
  const initialRole = searchParams.get('role') === 'client' ? 'client' : 'freelancer';

  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [role, setRole] = useState<UserRole>(initialRole);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const { user, profile, refreshProfile } = useAuthStore();
  const navigate = useNavigate();

  if (user && profile) {
    if (!profile.onboarding_completed) {
      return <Navigate to="/onboarding" replace />;
    }
    return <Navigate to={profile.role === 'client' ? '/client' : '/freelancer'} replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!isSupabaseConfigured) {
      const msg = 'Please configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY first.';
      setAuthError(msg);
      toast.error(msg);
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName.trim(),
              role,
            },
          },
        });
        if (error) throw error;

        if (data.session) {
          await refreshProfile();
          toast.success('Account created! Let us finish your profile.');
          navigate('/onboarding');
        } else {
          const info =
            'Account created! Check your inbox for the confirmation link before signing in (or disable "Confirm email" in Supabase Auth Providers for testing).';
          setAuthError(info);
          toast.success('Check your email to confirm your account, then sign in.');
          setMode('signin');
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await refreshProfile();
        toast.success('Welcome back to FlexWrk!');
      }
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Authentication failed.';
      const friendly = raw.toLowerCase().includes('email not confirmed')
        ? 'Email not confirmed yet. Click the confirmation link in your email, or confirm the user / disable "Confirm email" in Supabase → Authentication.'
        : raw;
      setAuthError(friendly);
      toast.error(friendly);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleAuth = async () => {
    setAuthError(null);
    if (!isSupabaseConfigured) {
      toast.error('Please configure Supabase environment variables first.');
      return;
    }
    setGoogleLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/onboarding`,
        },
      });
      if (error) {
        const friendly = error.message.toLowerCase().includes('provider')
          ? 'Google OAuth is not enabled in Supabase yet. Enable it under Supabase → Authentication → Sign In / Providers → Google.'
          : error.message;
        setAuthError(friendly);
        toast.error(friendly);
        setGoogleLoading(false);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      setAuthError(msg);
      toast.error(msg);
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col justify-center px-4 py-12">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="text-center">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <span className="text-2xl font-extrabold tracking-tight">
              Flex<span className="text-primary">Wrk</span>
            </span>
          </Link>
        </div>

        <Card className="border-border/80 shadow-lg">
          <CardHeader className="text-center">
            <div className="mx-auto mb-3 inline-flex rounded-xl bg-muted p-1">
              <button
                type="button"
                onClick={() => setMode('signin')}
                className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition-all ${
                  mode === 'signin' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setMode('signup')}
                className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition-all ${
                  mode === 'signup' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'
                }`}
              >
                Create Account
              </button>
            </div>
            <CardTitle>{mode === 'signin' ? 'Welcome back' : 'Join FlexWrk'}</CardTitle>
            <CardDescription>
              {mode === 'signin'
                ? 'Sign in to access your workspace, contracts, and messages.'
                : 'Choose how you want to use FlexWrk and get started in seconds.'}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {mode === 'signup' && (
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole('freelancer')}
                  className={`flex flex-col items-start rounded-xl border p-3 text-left transition-all ${
                    role === 'freelancer'
                      ? 'border-primary bg-primary/5 ring-1 ring-primary'
                      : 'border-border hover:bg-accent/50'
                  }`}
                >
                  <Code2 className="h-5 w-5 text-primary mb-1.5" />
                  <span className="text-sm font-bold">Freelancer</span>
                  <span className="text-[11px] text-muted-foreground">Find work &amp; get paid</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRole('client')}
                  className={`flex flex-col items-start rounded-xl border p-3 text-left transition-all ${
                    role === 'client'
                      ? 'border-primary bg-primary/5 ring-1 ring-primary'
                      : 'border-border hover:bg-accent/50'
                  }`}
                >
                  <Briefcase className="h-5 w-5 text-trust mb-1.5" />
                  <span className="text-sm font-bold">Client</span>
                  <span className="text-[11px] text-muted-foreground">Hire vetted talent</span>
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {mode === 'signup' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold">Full Name</label>
                  <Input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Rajagopal S"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold">Email Address</label>
                <Input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">Password</label>
                <Input
                  required
                  minLength={6}
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                />
              </div>

              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {mode === 'signin' ? 'Sign In' : `Continue as ${role === 'client' ? 'Client' : 'Freelancer'}`}
              </Button>
            </form>

            <div className="relative py-2">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">Or continue with</span>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              className="w-full"
              disabled={googleLoading}
              onClick={handleGoogleAuth}
            >
              {googleLoading && <Loader2 className="h-4 w-4 animate-spin" />}
              Continue with Google
            </Button>

            {authError && (
              <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {authError}
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
