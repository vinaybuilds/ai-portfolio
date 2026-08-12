import type { WorkflowNode } from '../types';
import './Blocks.css';

interface Props {
  content: string;
  nodes: WorkflowNode[];
}

export default function WorkflowBlock({ content, nodes }: Props) {
  return (
    <div className="workflow-block">
      <p className="msg-text">{content}</p>
      <div className="workflow-canvas">
        <div className="workflow-label">n8n workflow · connecting nodes…</div>
        <div className="workflow-nodes">
          {nodes.map((node, i) => (
            <div key={node.id} className="workflow-item">
              <div className={`wf-node ${node.status}`}>
                <div className="wf-title">{node.label}</div>
                <div className="wf-detail">{node.detail}</div>
                <div className="wf-status">
                  {node.status === 'pending' && 'Queued'}
                  {node.status === 'running' && 'Running…'}
                  {node.status === 'done' && 'Done'}
                  {node.status === 'error' && 'Plan locked'}
                </div>
              </div>
              {i < nodes.length - 1 && <div className={`wf-connector ${node.status}`} />}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
