import { ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

export function PublicFooter() {
  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link to="/" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <span className="text-lg font-extrabold tracking-tight">
                Flex<span className="text-primary">Wrk</span>
              </span>
            </Link>
            <p className="mt-3 max-w-sm text-sm text-muted-foreground leading-relaxed">
              Modern freelance marketplace built around verified talent, structured milestones,
              real-time collaboration, and transparent escrow protection.
            </p>
          </div>
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Marketplace
            </h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/jobs" className="text-muted-foreground hover:text-foreground">
                  Browse Open Jobs
                </Link>
              </li>
              <li>
                <Link to="/talent" className="text-muted-foreground hover:text-foreground">
                  Explore Top Talent
                </Link>
              </li>
              <li>
                <Link to="/auth?mode=signup" className="text-muted-foreground hover:text-foreground">
                  Post a Project
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Platform
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li>Milestone Escrow Protection</li>
              <li>Real-Time Contract Chat</li>
              <li>PostgreSQL + RLS Security</li>
            </ul>
          </div>
        </div>
        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row">
          <p>© {new Date().getFullYear()} FlexWrk Marketplace. Built with React, Express & PostgreSQL.</p>
          <p>Deployed on Vercel & Render</p>
        </div>
      </div>
    </footer>
  );
}
