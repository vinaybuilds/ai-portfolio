import type { ICPProfile, Lead, WorkflowNode } from '../types';

export const SAMPLE_LEADS: Lead[] = [
  {
    id: 'l1',
    name: 'Sarah Chen',
    title: 'VP of Sales',
    company: 'Northstar Analytics',
    email: 'sarah.chen@northstar.io',
    linkedin: 'linkedin.com/in/sarahchen',
    score: 94,
    selected: true,
  },
  {
    id: 'l2',
    name: 'Marcus Webb',
    title: 'Head of Growth',
    company: 'Lattice Labs',
    email: 'marcus@latticelabs.com',
    linkedin: 'linkedin.com/in/marcuswebb',
    score: 91,
    selected: true,
  },
  {
    id: 'l3',
    name: 'Priya Nair',
    title: 'Director of Revenue Ops',
    company: 'Clearpath CRM',
    email: 'priya.nair@clearpath.com',
    linkedin: 'linkedin.com/in/priyanair',
    score: 88,
    selected: true,
  },
  {
    id: 'l4',
    name: 'James Okonkwo',
    title: 'CRO',
    company: 'Beacon Soft',
    email: 'j.okonkwo@beaconsoft.com',
    linkedin: 'linkedin.com/in/jamesokonkwo',
    score: 86,
    selected: false,
  },
  {
    id: 'l5',
    name: 'Elena Rossi',
    title: 'Founder & CEO',
    company: 'Pulseboard',
    email: 'elena@pulseboard.co',
    linkedin: 'linkedin.com/in/elenarossi',
    score: 84,
    selected: true,
  },
  {
    id: 'l6',
    name: 'David Kim',
    title: 'Demand Gen Lead',
    company: 'OrbitStack',
    email: 'dkim@orbitstack.io',
    linkedin: 'linkedin.com/in/davidkim',
    score: 82,
    selected: false,
  },
];

export function buildResearchSteps(icp: ICPProfile): string[] {
  return [
    `Scanning market reports for ${icp.industry || 'your industry'}…`,
    `Mapping companies sized ${icp.companySize || 'target size'} in ${icp.geography || 'target regions'}…`,
    `Identifying decision-makers: ${icp.titles || 'target titles'}…`,
    `Pulling intent signals related to: ${icp.painPoints || 'stated pain points'}…`,
    'Calling ChatGPT 5.6 for ICP synthesis…',
    'Calling Claude 4.7 for competitive messaging angles…',
    'Compiling research brief for outreach sequences…',
  ];
}

export function buildWorkflowNodes(icp: ICPProfile, hasClosely: boolean, hasQuillbot: boolean): WorkflowNode[] {
  const nodes: WorkflowNode[] = [
    { id: 'n1', label: 'Trigger: Campaign setup', status: 'pending', detail: 'OutNow agent webhook' },
    { id: 'n2', label: 'ICP → Research', status: 'pending', detail: `n8n · web browse · ${icp.industry}` },
    { id: 'n3', label: 'AI model API', status: 'pending', detail: 'ChatGPT 5.6 + Claude 4.7' },
    { id: 'n4', label: 'Lead discovery', status: 'pending', detail: 'Enrich + score prospects' },
  ];

  if (hasClosely) {
    nodes.push({ id: 'n5', label: 'Closely sync', status: 'pending', detail: 'Push sequences to Closely' });
  } else {
    nodes.push({ id: 'n5', label: 'Closely sync', status: 'pending', detail: 'Requires Pro or Enterprise' });
  }

  nodes.push({ id: 'n6', label: 'Email sequence', status: 'pending', detail: 'Automate outbound email' });
  nodes.push({ id: 'n7', label: 'LinkedIn sequence', status: 'pending', detail: 'Connection + InMail flow' });

  if (hasQuillbot) {
    nodes.push({ id: 'n8', label: 'QuillBot humanize', status: 'pending', detail: 'Rewrite outreach copy' });
  } else {
    nodes.push({ id: 'n8', label: 'QuillBot humanize', status: 'pending', detail: 'Requires Pro or Enterprise' });
  }

  nodes.push({ id: 'n9', label: 'Launch campaign', status: 'pending', detail: 'Activate outreach' });
  return nodes;
}

export function humanizeMessage(product: string, leadName: string): { original: string; humanized: string } {
  const original = `Hi ${leadName}, I noticed your company could benefit from ${product || 'our solution'}. We help teams like yours scale outbound efficiently. Would you be open to a quick chat this week?`;
  const humanized = `Hey ${leadName} — quick one. Been looking at how teams in your space handle outbound, and figured ${product || 'what we’re building'} might actually save you some grind. Open to a 15-min chat if timing’s decent?`;
  return { original, humanized };
}

export const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
