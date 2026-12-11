import type { User } from '@supabase/supabase-js';
import { create } from 'zustand';
import { pingApiHealth } from '@/lib/api';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { ClientProfile, FreelancerProfile, Profile } from '@/types';

interface AuthState {
  user: User | null;
  profile: Profile | null;
  freelancerProfile: FreelancerProfile | null;
  clientProfile: ClientProfile | null;
  loading: boolean;
  initialized: boolean;
  apiAwake: boolean;
  initialize: () => () => void;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  profile: null,
  freelancerProfile: null,
  clientProfile: null,
  loading: true,
  initialized: false,
  apiAwake: false,

  refreshProfile: async () => {
    const user = get().user;
    if (!user || !isSupabaseConfigured) return;

    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    if (!profile) {
      set({ profile: null, freelancerProfile: null, clientProfile: null });
      return;
    }

    if (profile.role === 'freelancer') {
      const { data: fl } = await supabase
        .from('freelancer_profiles')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();
      set({ profile: profile as Profile, freelancerProfile: fl as FreelancerProfile | null, clientProfile: null });
    } else {
      const { data: cl } = await supabase
        .from('client_profiles')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();
      set({ profile: profile as Profile, clientProfile: cl as ClientProfile | null, freelancerProfile: null });
    }
  },

  initialize: () => {
    if (!isSupabaseConfigured) {
      set({ loading: false, initialized: true });
      return () => {};
    }

    // Wake Render backend in background if user opens app
    pingApiHealth().then((res) => set({ apiAwake: res.ok }));

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      set({ user: session?.user ?? null });
      if (session?.user) {
        await get().refreshProfile();
      }
      set({ loading: false, initialized: true });
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      set({ user: session?.user ?? null });
      if (session?.user) {
        await get().refreshProfile();
      } else {
        set({ profile: null, freelancerProfile: null, clientProfile: null });
      }
      set({ loading: false, initialized: true });
    });

    return () => subscription.unsubscribe();
  },

  signOut: async () => {
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
    set({ user: null, profile: null, freelancerProfile: null, clientProfile: null });
  },
}));
