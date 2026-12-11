export type UserRole = 'client' | 'freelancer';
export type AvailabilityStatus = 'available' | 'busy' | 'unavailable';
export type ExperienceLevel = 'entry' | 'intermediate' | 'expert';
export type BudgetType = 'fixed' | 'hourly';
export type JobStatus = 'open' | 'in_progress' | 'completed' | 'cancelled';
export type ProposalStatus = 'pending' | 'shortlisted' | 'accepted' | 'rejected' | 'withdrawn';
export type ContractStatus = 'active' | 'completed' | 'disputed' | 'cancelled';
export type EscrowStatus = 'unfunded' | 'funded' | 'released' | 'refunded';
export type WorkStatus = 'pending' | 'in_progress' | 'submitted' | 'revision_requested' | 'approved';

export interface Profile {
  id: string;
  role: UserRole;
  full_name: string;
  email: string;
  avatar_url: string;
  headline: string;
  bio: string;
  location: string;
  timezone: string;
  onboarding_completed: boolean;
  created_at: string;
}

export interface FreelancerProfile {
  user_id: string;
  hourly_rate: number;
  availability: AvailabilityStatus;
  experience_level: ExperienceLevel;
  skills: string[];
  categories: string[];
  rating_avg: number;
  rating_count: number;
  completed_jobs: number;
  total_earned: number;
  github_url: string;
  portfolio_url: string;
}

export interface ClientProfile {
  user_id: string;
  company_name: string;
  industry: string;
  website: string;
  verified_payment: boolean;
  total_spent: number;
  jobs_posted: number;
}

export interface FreelancerCardData extends Profile {
  freelancer_profiles: FreelancerProfile;
}

export interface PortfolioItem {
  id: string;
  freelancer_id: string;
  title: string;
  description: string;
  category: string;
  tech_stack: string[];
  cover_image_url: string;
  live_url: string;
  repo_url: string;
  created_at: string;
}

export interface Job {
  id: string;
  client_id: string;
  title: string;
  description: string;
  category: string;
  skills_required: string[];
  budget_type: BudgetType;
  budget_min: number;
  budget_max: number;
  experience_level: ExperienceLevel;
  duration_estimate: string;
  status: JobStatus;
  proposals_count: number;
  created_at: string;
  client?: Pick<Profile, 'id' | 'full_name' | 'avatar_url' | 'location'> & {
    client_profiles?: Pick<ClientProfile, 'company_name' | 'verified_payment'> | null;
  };
}

export interface ProposedMilestone {
  title: string;
  description?: string;
  amount: number;
}

export interface Proposal {
  id: string;
  job_id: string;
  freelancer_id: string;
  cover_letter: string;
  bid_amount: number;
  estimated_days: number;
  proposed_milestones: ProposedMilestone[];
  status: ProposalStatus;
  created_at: string;
  job?: Job;
  freelancer?: Profile & { freelancer_profiles?: FreelancerProfile | null };
}

export interface Contract {
  id: string;
  job_id: string;
  proposal_id: string;
  client_id: string;
  freelancer_id: string;
  title: string;
  total_amount: number;
  payment_mode: 'simulated' | 'stripe' | 'razorpay';
  status: ContractStatus;
  started_at: string;
  completed_at: string | null;
  client?: Pick<Profile, 'id' | 'full_name' | 'avatar_url' | 'headline'>;
  freelancer?: Pick<Profile, 'id' | 'full_name' | 'avatar_url' | 'headline'>;
  milestones?: Milestone[];
}

export interface Milestone {
  id: string;
  contract_id: string;
  order_index: number;
  title: string;
  description: string;
  amount: number;
  due_date: string | null;
  escrow_status: EscrowStatus;
  work_status: WorkStatus;
  updated_at: string;
  deliverables?: Deliverable[];
}

export interface Attachment {
  name: string;
  url: string;
  size?: number;
  type?: string;
}

export interface Deliverable {
  id: string;
  milestone_id: string;
  submitted_by: string;
  notes: string;
  attachments: Attachment[];
  feedback: string;
  created_at: string;
}

export interface Conversation {
  id: string;
  job_id: string | null;
  contract_id: string | null;
  client_id: string;
  freelancer_id: string;
  last_message_preview: string;
  last_message_at: string;
  client?: Pick<Profile, 'id' | 'full_name' | 'avatar_url' | 'headline'>;
  freelancer?: Pick<Profile, 'id' | 'full_name' | 'avatar_url' | 'headline'>;
}

export interface ChatMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  attachments: Attachment[];
  read_at: string | null;
  deleted_at: string | null;
  created_at: string;
}

export interface EscrowTransaction {
  id: string;
  contract_id: string;
  milestone_id: string;
  payer_id: string;
  payee_id: string;
  amount: number;
  platform_fee: number;
  provider: 'simulated' | 'stripe' | 'razorpay';
  provider_ref: string;
  type: 'fund' | 'release' | 'refund';
  status: 'pending' | 'succeeded' | 'failed';
  created_at: string;
  contract?: { title: string };
}

export interface Review {
  id: string;
  contract_id: string;
  reviewer_id: string;
  reviewee_id: string;
  rating: number;
  comment: string;
  created_at: string;
  reviewer?: Pick<Profile, 'id' | 'full_name' | 'avatar_url' | 'headline'>;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string;
  link: string;
  is_read: boolean;
  created_at: string;
}
