import { useEffect, useState } from 'react';
import { Globe } from 'lucide-react';
import './Blocks.css';

interface Props {
  content: string;
  steps: string[];
}

export default function ResearchBlock({ content, steps }: Props) {
  const [visible, setVisible] = useState(0);

  useEffect(() => {
    setVisible(0);
    const timers: number[] = [];
    steps.forEach((_, i) => {
      timers.push(window.setTimeout(() => setVisible(i + 1), (i + 1) * 650));
    });
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [steps]);

  return (
    <div className="research-block">
      <p className="msg-text">{content}</p>
      <div className="research-list">
        <div className="research-head">
          <Globe size={14} />
          Live research
        </div>
        {steps.map((step, i) => (
          <div key={step} className={`research-step ${i < visible ? 'show' : ''}`}>
            <span className={`status-mark ${i < visible - 1 ? 'done' : i === visible - 1 ? 'run' : ''}`} />
            {step}
          </div>
        ))}
      </div>
    </div>
  );
}
