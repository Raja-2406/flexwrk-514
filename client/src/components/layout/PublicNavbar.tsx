import { useState } from 'react';
import { Menu, Moon, ShieldCheck, Sun, X } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/stores/authStore';
import { useThemeStore } from '@/stores/themeStore';

export function PublicNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { theme, toggleTheme } = useThemeStore();
  const { user, profile } = useAuthStore();

  const dashboardPath = profile?.role === 'client' ? '/client' : '/freelancer';

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <span className="text-xl font-extrabold tracking-tight">
            Flex<span className="text-primary">Wrk</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-7 md:flex">
          <NavLink
            to="/jobs"
            className={({ isActive }) =>
              `text-sm font-semibold transition-colors ${
                isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
              }`
            }
          >
            Browse Jobs
          </NavLink>
          <NavLink
            to="/talent"
            className={({ isActive }) =>
              `text-sm font-semibold transition-colors ${
                isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
              }`
            }
          >
            Find Talent
          </NavLink>
          <a
            href="/#how-it-works"
            className="text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors"
          >
            How Escrow Works
          </a>
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          <button
            type="button"
            onClick={toggleTheme}
            className="rounded-lg border border-border bg-card p-2 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {user ? (
            <Link to={dashboardPath}>
              <Button>Open Workspace</Button>
            </Link>
          ) : (
            <>
              <Link to="/auth">
                <Button variant="ghost">Sign In</Button>
              </Link>
              <Link to="/auth?mode=signup">
                <Button>Get Started</Button>
              </Link>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={toggleTheme}
            className="rounded-lg border border-border bg-card p-2 text-muted-foreground"
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="rounded-lg border border-border bg-card p-2"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-border bg-card px-4 py-4 space-y-3 md:hidden">
          <Link to="/jobs" onClick={() => setMobileOpen(false)} className="block text-sm font-semibold py-1.5">
            Browse Jobs
          </Link>
          <Link to="/talent" onClick={() => setMobileOpen(false)} className="block text-sm font-semibold py-1.5">
            Find Talent
          </Link>
          <div className="pt-2 flex gap-2">
            {user ? (
              <Link to={dashboardPath} className="w-full" onClick={() => setMobileOpen(false)}>
                <Button className="w-full">Open Workspace</Button>
              </Link>
            ) : (
              <>
                <Link to="/auth" className="flex-1" onClick={() => setMobileOpen(false)}>
                  <Button variant="outline" className="w-full">Sign In</Button>
                </Link>
                <Link to="/auth?mode=signup" className="flex-1" onClick={() => setMobileOpen(false)}>
                  <Button className="w-full">Get Started</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
