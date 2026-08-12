import type { Plan } from '../types';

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
      'QuillBot humanization',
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
      'Priority QuillBot routing',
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
  chatLabel: 'Live helpline',
};

export function getPlan(id: string): Plan {
  return PLANS.find((p) => p.id === id) ?? PLANS[0];
}
