export type PlanId = 'free' | 'pro' | 'enterprise';

export type CampaignChannel = 'email' | 'linkedin' | 'both';

export interface Plan {
  id: PlanId;
  name: string;
  price: string;
  priceNote: string;
  credits: number;
  maxCampaigns: number;
  maxLeads: number;
  channels: CampaignChannel[];
  closely: boolean;
  quillbot: boolean;
  n8nWorkflows: number;
  features: string[];
}

export interface User {
  id: string;
  name: string;
  email: string;
  plan: PlanId;
  credits: number;
  closelyConnected: boolean;
}

export interface ChatThread {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
}

export type MessageRole = 'assistant' | 'user' | 'system';

export type MessageKind =
  | 'text'
  | 'ready_prompt'
  | 'icp_form'
  | 'research'
  | 'workflow'
  | 'leads'
  | 'outreach'
  | 'plan_gate'
  | 'credits';

export interface ICPProfile {
  industry: string;
  companySize: string;
  titles: string;
  geography: string;
  painPoints: string;
  product: string;
}

export interface Lead {
  id: string;
  name: string;
  title: string;
  company: string;
  email: string;
  linkedin: string;
  score: number;
  selected: boolean;
}

export interface WorkflowNode {
  id: string;
  label: string;
  status: 'pending' | 'running' | 'done' | 'error';
  detail?: string;
}

export interface ChatMessage {
  id: string;
  role: MessageRole;
  kind: MessageKind;
  content: string;
  timestamp: number;
  icp?: ICPProfile;
  nodes?: WorkflowNode[];
  leads?: Lead[];
  researchSteps?: string[];
  humanizedPreview?: { original: string; humanized: string };
}

export type AgentStep =
  | 'welcome'
  | 'awaiting_ready'
  | 'icp'
  | 'research'
  | 'workflow'
  | 'leads'
  | 'outreach'
  | 'complete';
