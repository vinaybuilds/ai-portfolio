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

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  plan: PlanId;
  credits: number;
  closelyConnected: boolean;
  provider?: string;
}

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
  source?: string;
}

export type MessageKind =
  | 'text'
  | 'ready_prompt'
  | 'icp_form'
  | 'research'
  | 'workflow'
  | 'leads'
  | 'outreach'
  | 'plan_gate'
  | 'credits'
  | 'status';

export interface WorkflowNode {
  id: string;
  label: string;
  status: 'pending' | 'running' | 'done' | 'error';
  detail?: string;
}

export interface ChatMessageDTO {
  id: string;
  role: 'assistant' | 'user' | 'system';
  kind: MessageKind;
  content: string;
  timestamp: number;
  icp?: ICPProfile;
  nodes?: WorkflowNode[];
  leads?: Lead[];
  researchSteps?: string[];
  humanizedPreview?: { original: string; humanized: string };
}

export const PLANS: Plan[] = [
  {
    id: 'free',
    name: 'Free',
    price: '$0',
    priceNote: 'forever',
    credits: 50,
    maxCampaigns: 1,
    maxLeads: 25,
    channels: ['email'],
    closely: false,
    quillbot: false,
    n8nWorkflows: 1,
    features: [
      '1 outbound campaign',
      '25 leads / month',
      'Email automation only',
      '50 AI credits',
      'Basic market research',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    price: '$79',
    priceNote: '/ month',
    credits: 500,
    maxCampaigns: 5,
    maxLeads: 500,
    channels: ['both'],
    closely: true,
    quillbot: true,
    n8nWorkflows: 5,
    features: [
      '5 campaigns',
      '500 leads / month',
      'Email + LinkedIn automation',
      'Closely account sync',
      'Message humanization',
      '500 AI credits',
      'n8n multi-workflow',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: 'Custom',
    priceNote: 'talk to sales',
    credits: 5000,
    maxCampaigns: 50,
    maxLeads: 10000,
    channels: ['both'],
    closely: true,
    quillbot: true,
    n8nWorkflows: 50,
    features: [
      'Unlimited campaign setups',
      '10k+ leads / month',
      'Full Closely automation',
      'Priority humanization',
      'Custom n8n pipelines',
      'Dedicated success manager',
      'SLA + helpline priority',
    ],
  },
];

export const CREDIT_PACKS = [
  { id: 'pack_100', credits: 100, price: 19, label: '100 credits' },
  { id: 'pack_500', credits: 500, price: 69, label: '500 credits' },
  { id: 'pack_2000', credits: 2000, price: 199, label: '2,000 credits' },
];

export const SUPPORT = {
  phone: '+1 (888) 668-9669',
  email: 'help@outnow.ai',
  hours: 'Mon–Fri 8am–8pm ET',
};

export function getPlan(id: string): Plan {
  return PLANS.find((p) => p.id === id) ?? PLANS[0];
}

export function uid(prefix = '') {
  return `${prefix}${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}
