import { useState, type FormEvent } from 'react';
import type { ICPProfile } from '../types';
import './Blocks.css';

interface Props {
  onSubmit: (icp: ICPProfile) => void;
}

export default function IcpForm({ onSubmit }: Props) {
  const [form, setForm] = useState<ICPProfile>({
    industry: '',
    companySize: '51–200',
    titles: '',
    geography: '',
    painPoints: '',
    product: '',
  });
  const [locked, setLocked] = useState(false);

  const set = (key: keyof ICPProfile, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (locked) return;
    if (!form.industry.trim() || !form.titles.trim()) return;
    setLocked(true);
    onSubmit(form);
  };

  return (
    <form className="icp-form" onSubmit={submit}>
      <label>
        Industry / vertical
        <input
          value={form.industry}
          onChange={(e) => set('industry', e.target.value)}
          placeholder="e.g. B2B SaaS, fintech, healthcare"
          disabled={locked}
          required
        />
      </label>
      <label>
        Company size
        <select
          value={form.companySize}
          onChange={(e) => set('companySize', e.target.value)}
          disabled={locked}
        >
          <option>1–10</option>
          <option>11–50</option>
          <option>51–200</option>
          <option>201–1000</option>
          <option>1000+</option>
        </select>
      </label>
      <label>
        Target titles
        <input
          value={form.titles}
          onChange={(e) => set('titles', e.target.value)}
          placeholder="VP Sales, Head of Growth, CRO"
          disabled={locked}
          required
        />
      </label>
      <label>
        Geography
        <input
          value={form.geography}
          onChange={(e) => set('geography', e.target.value)}
          placeholder="US, UK, DACH…"
          disabled={locked}
        />
      </label>
      <label>
        Pain points
        <textarea
          value={form.painPoints}
          onChange={(e) => set('painPoints', e.target.value)}
          placeholder="What problem do you solve for them?"
          rows={2}
          disabled={locked}
        />
      </label>
      <label>
        Your product / offer
        <input
          value={form.product}
          onChange={(e) => set('product', e.target.value)}
          placeholder="Outbound AI agent, CRM add-on…"
          disabled={locked}
        />
      </label>
      <button type="submit" className="block-primary" disabled={locked}>
        {locked ? 'ICP saved' : 'Run research'}
      </button>
    </form>
  );
}
