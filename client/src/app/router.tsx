import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { AuthPage } from '@/features/auth/AuthPage';
import { OnboardingPage } from '@/features/auth/OnboardingPage';
import { ProtectedRoute } from '@/features/auth/ProtectedRoute';
import { ClientBillingPage } from '@/features/client-dashboard/ClientBillingPage';
import { ClientJobsPage } from '@/features/client-dashboard/ClientJobsPage';
import { ClientOverviewPage } from '@/features/client-dashboard/ClientOverviewPage';
import { PostJobPage } from '@/features/client-dashboard/PostJobPage';
import { ContractDetailPage } from '@/features/contracts/ContractDetailPage';
import { ContractsListPage } from '@/features/contracts/ContractsListPage';
import { FindWorkPage } from '@/features/freelancer-dashboard/FindWorkPage';
import { FreelancerEarningsPage } from '@/features/freelancer-dashboard/FreelancerEarningsPage';
import { FreelancerOverviewPage } from '@/features/freelancer-dashboard/FreelancerOverviewPage';
import { MyProposalsPage } from '@/features/freelancer-dashboard/MyProposalsPage';
import { PortfolioManagerPage } from '@/features/freelancer-dashboard/PortfolioManagerPage';
import { BrowseJobsPage } from '@/features/marketplace/BrowseJobsPage';
import { BrowseTalentPage } from '@/features/marketplace/BrowseTalentPage';
import { LandingPage } from '@/features/marketplace/LandingPage';
import { PublicProfilePage } from '@/features/marketplace/PublicProfilePage';
import { ChatWorkspacePage } from '@/features/messaging/ChatWorkspacePage';
import { SettingsPage } from '@/features/settings/SettingsPage';

function DashboardLayoutRoute({ role }: { role?: 'client' | 'freelancer' }) {
  return (
    <ProtectedRoute requiredRole={role}>
      <DashboardShell>
        <Outlet />
      </DashboardShell>
    </ProtectedRoute>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Marketplace Routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/jobs" element={<BrowseJobsPage />} />
        <Route path="/talent" element={<BrowseTalentPage />} />
        <Route path="/talent/:id" element={<PublicProfilePage />} />

        {/* Unified Auth & Onboarding */}
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/onboarding" element={<OnboardingPage />} />

        {/* Legacy auth route redirects */}
        <Route path="/login" element={<Navigate to="/auth" replace />} />
        <Route path="/signup" element={<Navigate to="/auth?mode=signup" replace />} />
        <Route path="/client-login" element={<Navigate to="/auth?role=client" replace />} />
        <Route path="/freelancer-login" element={<Navigate to="/auth?role=freelancer" replace />} />

        {/* Client Workspace */}
        <Route path="/client" element={<DashboardLayoutRoute role="client" />}>
          <Route index element={<ClientOverviewPage />} />
          <Route path="post-job" element={<PostJobPage />} />
          <Route path="jobs" element={<ClientJobsPage />} />
          <Route path="contracts" element={<ContractsListPage />} />
          <Route path="contracts/:id" element={<ContractDetailPage />} />
          <Route path="billing" element={<ClientBillingPage />} />
        </Route>

        {/* Freelancer Workspace */}
        <Route path="/freelancer" element={<DashboardLayoutRoute role="freelancer" />}>
          <Route index element={<FreelancerOverviewPage />} />
          <Route path="jobs" element={<FindWorkPage />} />
          <Route path="proposals" element={<MyProposalsPage />} />
          <Route path="contracts" element={<ContractsListPage />} />
          <Route path="contracts/:id" element={<ContractDetailPage />} />
          <Route path="portfolio" element={<PortfolioManagerPage />} />
          <Route path="earnings" element={<FreelancerEarningsPage />} />
        </Route>

        {/* Shared Authenticated Workspace Routes */}
        <Route element={<DashboardLayoutRoute />}>
          <Route path="/messages" element={<ChatWorkspacePage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
