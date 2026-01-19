import React from 'react';
import { Handle, Position } from 'reactflow';
import { Box } from 'lucide-react';

const SystemNode = ({ data, selected }) => {
    return (
        <div className={`c4-node c4-system ${data.tags?.includes('Existing System') ? 'existing' : ''} ${selected ? 'selected' : ''}`}>
            <Handle type="target" position={Position.Top} />

            <div className="c4-node-header">
                <Box size={16} />
                <span className="c4-node-type">Software System</span>
            </div>

            <div className="c4-node-content">
                <div className="c4-node-label">{data.label}</div>
                {data.description && (
                    <div className="c4-node-description">{data.description}</div>
                )}
                {data.tags?.includes('Existing System') && (
                    <div className="c4-node-tag">Existing System</div>
                )}
            </div>

            <Handle type="source" position={Position.Bottom} />
        </div>
    );
};

export default SystemNode;
