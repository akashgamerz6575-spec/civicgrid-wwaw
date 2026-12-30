import React from 'react';
import { AgentNodeId, TraceEvent } from '../core/types';
import { Network } from 'lucide-react';

interface AgentTopologyProps {
  trace: TraceEvent[];
}

const PIPELINE_NODES: Array<{ id: AgentNodeId; role: string; label: string }> = [
  { id: 'civicgrid-front', role: 'front_agent', label: 'Coordinator' },
  { id: 'intake_agent', role: 'specialist', label: 'Intake Parser' },
  { id: 'triage_agent', role: 'specialist', label: 'Priority Triage' },
  { id: 'logistics_agent', role: 'specialist', label: 'Peer & Stock Match' },
  { id: 'dispatch_agent', role: 'executor', label: 'Courier Dispatch' },
];

export const AgentTopology: React.FC<AgentTopologyProps> = ({ trace }) => {
  const traceByAgent = new Map<AgentNodeId, TraceEvent>();
  for (const ev of trace) {
    traceByAgent.set(ev.agentId, ev);
  }

  return (
    <div className="panel">
      <div className="panel-header">
        <h2 className="panel-title">
          <Network size={16} color="#38bdf8" />
          WWAW Multi-Agent Network Topology
        </h2>
        <span className="pill cyan">network: mutual-aid-dispatch</span>
      </div>

      <div className="topology-grid">
        {PIPELINE_NODES.map((node) => {
          const ev = traceByAgent.get(node.id);
          const statusClass = ev
            ? ev.status === 'warning'
              ? 'warning'
              : 'active'
            : '';

          return (
            <div key={node.id} className={`agent-node ${statusClass}`}>
              <span className="agent-node-role">{node.role}</span>
              <span className="agent-node-name">{node.label}</span>
              <span className="agent-node-status">
                {ev ? `${ev.action} (${ev.durationMs}ms)` : 'Standby'}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
