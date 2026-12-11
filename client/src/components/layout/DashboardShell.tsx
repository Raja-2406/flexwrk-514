import { useState, type ReactNode } from 'react';
import {
  Briefcase,
  Compass,
  FileCheck2,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  PlusCircle,
  Settings,
  ShieldCheck,
  Sun,
  Wallet,
  X,
} from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Avatar } from '@/components/shared/Avatar';
import { NotificationBell } from '@/features/notifications/NotificationBell';
import { isSupabaseConfigured } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';
import { useThemeStore } from '@/stores/themeStore';

interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
  end?: boolean;
}

export function DashboardShell({ children }: { children: ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { profile, signOut } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();
  const navigate = useNavigate();

  const isClient = profile?.role === 'client';

  const navItems: NavItem[] = isClient
    ? [
        { to: '/client', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
        { to: '/client/post-job', label: 'Post a Job', icon: <PlusCircle className="h-4 w-4" /> },
        { to: '/client/jobs', label: 'My Jobs & Proposals', icon: <Briefcase className="h-4 w-4" /> },
        { to: '/client/contracts', label: 'Active Contracts', icon: <FileCheck2 className="h-4 w-4" /> },
        { to: '/talent', label: 'Browse Talent', icon: <Compass className="h-4 w-4" /> },
        { to: '/messages', label: 'Messages', icon: <MessageSquare className="h-4 w-4" /> },
        { to: '/client/billing', label: 'Escrow & Billing', icon: <Wallet className="h-4 w-4" /> },
        { to: '/settings', label: 'Profile & Settings', icon: <Settings className="h-4 w-4" /> },
      ]
    : [
        { to: '/freelancer', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
        { to: '/freelancer/jobs', label: 'Find Work', icon: <Compass className="h-4 w-4" /> },
        { to: '/freelancer/proposals', label: 'My Proposals', icon: <Briefcase className="h-4 w-4" /> },
        { to: '/freelancer/contracts', label: 'Contracts & Milestones', icon: <FileCheck2 className="h-4 w-4" /> },
        { to: '/freelancer/portfolio', label: 'Portfolio', icon: <FolderKanban className="h-4 w-4" /> },
        { to: '/messages', label: 'Messages', icon: <MessageSquare className="h-4 w-4" /> },
        { to: '/freelancer/earnings', label: 'Earnings Ledger', icon: <Wallet className="h-4 w-4" /> },
        { to: '/settings', label: 'Profile & Settings', icon: <Settings className="h-4 w-4" /> },
      ];

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <Link to="/" className="flex items-center gap-2.5 px-2 py-1.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <span className="text-lg font-extrabold tracking-tight">
            Flex<span className="text-primary">Wrk</span>
          </span>
        </Link>

        <div className="mt-4 rounded-xl border border-border bg-muted/40 px-3 py-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            {isClient ? 'Client Workspace' : 'Freelancer Workspace'}
          </span>
        </div>

        <nav className="mt-4 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                }`
              }
            >
              {item.icon}
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="space-y-3 border-t border-border pt-4">
        <div className="flex items-center gap-3 px-2">
          <Avatar src={profile?.avatar_url} name={profile?.full_name} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{profile?.full_name || 'FlexWrk User'}</p>
            <p className="truncate text-xs text-muted-foreground">{profile?.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-border bg-card lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/60" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 w-72 bg-card border-r border-border">{sidebarContent}</aside>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="relative z-10 m-3 h-9 w-9 rounded-full bg-card p-2 text-foreground shadow"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/85 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-border bg-card p-2 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link to="/jobs" className="hidden text-xs font-semibold text-muted-foreground hover:text-primary sm:inline-block">
              Marketplace Feed
            </Link>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-lg border border-border bg-card p-2 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <NotificationBell />
          </div>
        </header>

        {!isSupabaseConfigured && (
          <div className="border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs text-amber-700 dark:text-amber-300 sm:px-6">
            Supabase environment variables are not configured yet. Copy <code>client/.env.example</code> to{' '}
            <code>client/.env</code> and add your Supabase URL &amp; anon key to enable live persistence.
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
