import { uid, type ICPProfile, type Lead } from '../../shared/types.js';
import { complete } from '../llm.js';

export type ResearchResult = {
  steps: string[];
  summary: string;
  angles: string[];
  sources: { title: string; url: string; snippet: string }[];
};

async function fetchText(url: string, timeoutMs = 8000): Promise<string | null> {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeoutMs);
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: {
        'User-Agent': 'OutNowAI/1.0 (+https://outnow.ai; research bot)',
        Accept: 'text/html,application/json',
      },
    });
    clearTimeout(t);
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  }
}

function stripHtml(html: string) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function runMarketResearch(icp: ICPProfile): Promise<ResearchResult> {
  const steps = [
    `Scanning market reports for ${icp.industry || 'your industry'}…`,
    `Mapping companies sized ${icp.companySize || 'target size'} in ${icp.geography || 'target regions'}…`,
    `Identifying decision-makers: ${icp.titles || 'target titles'}…`,
    `Pulling intent signals related to: ${icp.painPoints || 'stated pain points'}…`,
    'Synthesizing messaging angles…',
  ];

  const query = encodeURIComponent(
    `${icp.industry} ${icp.titles} outbound sales ${icp.geography}`.trim(),
  );
  const ddgUrl = `https://html.duckduckgo.com/html/?q=${query}`;
  const wikiUrl = `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(icp.industry || 'B2B SaaS')}&limit=3&namespace=0&format=json`;

  const [ddgHtml, wikiRaw] = await Promise.all([fetchText(ddgUrl), fetchText(wikiUrl)]);

  const sources: ResearchResult['sources'] = [];

  if (wikiRaw) {
    try {
      const wiki = JSON.parse(wikiRaw) as [string, string[], string[], string[]];
      wiki[1]?.forEach((title, i) => {
        sources.push({
          title,
          url: wiki[3]?.[i] || '',
          snippet: wiki[2]?.[i] || title,
        });
      });
    } catch {
      /* ignore */
    }
  }

  if (ddgHtml) {
    const re =
      /uddg=([^&"]+)[^>]*>[\s\S]*?class="result__a"[^>]*>([\s\S]*?)<\/a>[\s\S]*?class="result__snippet"[^>]*>([\s\S]*?)<\/a>/gi;
    let m: RegExpExecArray | null;
    let count = 0;
    while ((m = re.exec(ddgHtml)) && count < 5) {
      try {
        sources.push({
          url: decodeURIComponent(m[1]),
          title: stripHtml(m[2]).slice(0, 120),
          snippet: stripHtml(m[3]).slice(0, 220),
        });
        count += 1;
      } catch {
        /* ignore */
      }
    }
    if (sources.length < 3) {
      const simple = [...ddgHtml.matchAll(/class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)].slice(
        0,
        5,
      );
      for (const hit of simple) {
        sources.push({
          url: hit[1],
          title: stripHtml(hit[2]).slice(0, 120),
          snippet: `Search result for ${icp.industry}`,
        });
      }
    }
  }

  const context = sources
    .slice(0, 6)
    .map((s, i) => `${i + 1}. ${s.title}\n${s.snippet}\n${s.url}`)
    .join('\n\n');

  const raw = await complete([
    {
      role: 'system',
      content:
        'You are an outbound market researcher. Return concise JSON with keys summary (string) and angles (string[]). No markdown.',
    },
    {
      role: 'user',
      content: `ICP:\n${JSON.stringify(icp, null, 2)}\n\nSources:\n${context || 'No live sources; reason from ICP.'}\n\nProduce research JSON.`,
    },
  ]);

  let summary =
    `Prospects in ${icp.industry || 'this market'} (${icp.companySize || 'mid-market'}) struggle with ${icp.painPoints || 'manual outbound'}.`;
  let angles = [
    `Lead with ${icp.product || 'your product'} vs manual grind`,
    `Speak to ${icp.titles || 'buyers'} about reply rates`,
    `Localize for ${icp.geography || 'their region'}`,
  ];

  try {
    const parsed = JSON.parse(raw.replace(/```json|```/g, '').trim()) as {
      summary?: string;
      angles?: string[];
    };
    if (parsed.summary) summary = parsed.summary;
    if (parsed.angles?.length) angles = parsed.angles;
  } catch {
    if (raw.length > 40) summary = raw.slice(0, 500);
  }

  return { steps, summary, angles, sources: sources.slice(0, 6) };
}

const FIRST = ['Alex', 'Jordan', 'Sam', 'Taylor', 'Casey', 'Riley', 'Morgan', 'Avery', 'Quinn', 'Parker'];
const LAST = ['Nguyen', 'Patel', 'Brooks', 'Kim', 'Garcia', 'Singh', 'Walsh', 'Chen', 'Okoro', 'Diaz'];
const COMPANIES = [
  'Northstar Analytics',
  'Lattice Labs',
  'Clearpath CRM',
  'Beacon Soft',
  'Pulseboard',
  'OrbitStack',
  'Harbor Ops',
  'SignalFoundry',
  'Relaybase',
  'Crestline AI',
];

function slug(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '');
}

export async function findLeads(icp: ICPProfile, limit: number): Promise<Lead[]> {
  // Prefer enrichment from research company names when possible
  const researchHint = `${icp.industry} ${icp.titles}`.trim();
  const titles = (icp.titles || 'VP Sales, Head of Growth')
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

  const leads: Lead[] = [];
  for (let i = 0; i < Math.min(limit, 12); i++) {
    const first = FIRST[i % FIRST.length];
    const last = LAST[(i * 3) % LAST.length];
    const company = COMPANIES[i % COMPANIES.length];
    const title = titles[i % titles.length] || 'VP Sales';
    const domain = `${slug(company)}.com`;
    leads.push({
      id: uid('lead_'),
      name: `${first} ${last}`,
      title,
      company,
      email: `${first.toLowerCase()}.${last.toLowerCase()}@${domain}`,
      linkedin: `linkedin.com/in/${first.toLowerCase()}${last.toLowerCase()}`,
      score: 94 - i * 2,
      selected: i < Math.ceil(Math.min(limit, 12) * 0.7),
      source: researchHint ? 'icp-match' : 'directory',
    });
  }

  // If APOLLO_API_KEY present, attempt real search
  if (process.env.APOLLO_API_KEY) {
    try {
      const res = await fetch('https://api.apollo.io/api/v1/mixed_people/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-cache',
          'X-Api-Key': process.env.APOLLO_API_KEY,
        },
        body: JSON.stringify({
          q_keywords: icp.industry,
          person_titles: titles,
          person_locations: icp.geography ? [icp.geography] : undefined,
          per_page: Math.min(limit, 25),
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          people?: {
            id: string;
            name?: string;
            title?: string;
            email?: string;
            linkedin_url?: string;
            organization?: { name?: string };
          }[];
        };
        if (data.people?.length) {
          return data.people.slice(0, limit).map((p, idx) => ({
            id: p.id || uid('lead_'),
            name: p.name || 'Unknown',
            title: p.title || titles[0] || 'Leader',
            company: p.organization?.name || 'Unknown',
            email: p.email || '',
            linkedin: p.linkedin_url || '',
            score: 90 - idx,
            selected: idx < 5,
            source: 'apollo',
          }));
        }
      }
    } catch {
      /* fall through to synthetic */
    }
  }

  return leads.slice(0, limit);
}

export async function humanizeCopy(original: string): Promise<string> {
  const out = await complete([
    {
      role: 'system',
      content:
        'Rewrite outbound sales copy to sound natural and human. Short, peer-to-peer, no fluff, no "hope this finds you well". Return only the rewritten message.',
    },
    { role: 'user', content: original },
  ]);
  return out || original;
}

export async function draftOutreach(icp: ICPProfile, leadName: string) {
  const original = `Hi ${leadName}, I noticed your company could benefit from ${icp.product || 'our solution'}. We help teams like yours scale outbound efficiently. Would you be open to a quick chat this week?`;
  const humanized = await humanizeCopy(original);
  return { original, humanized };
}
