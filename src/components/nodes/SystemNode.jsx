import React from 'react';
import { Handle, Position } from 'reactflow';
import { Box } from 'lucide-react';

const SystemNode = ({ data, selected }) => {
    const nodeStyle = data.style || {};
    const shape = nodeStyle.shape || 'rounded-rectangle';

    return (
        <div
            className={`c4-node c4-system ${data.tags?.includes('Existing System') ? 'existing' : ''} ${shape} ${selected ? 'selected' : ''}`}
            style={{
                background: nodeStyle.backgroundColor,
                borderColor: nodeStyle.borderColor,
                color: nodeStyle.color,
                borderStyle: nodeStyle.borderStyle,
                borderWidth: nodeStyle.borderWidth ? `${nodeStyle.borderWidth}px` : undefined,
                borderRadius: shape === 'rounded-rectangle' ? '12px' : shape === 'cylinder' ? '0' : '4px',
                opacity: nodeStyle.opacity,
                filter: nodeStyle.filter,
                boxShadow: nodeStyle.boxShadow
            }}
        >
            {shape === 'cylinder' && (
                <div className="cylinder-top" style={{ backgroundColor: nodeStyle.backgroundColor || 'inherit', borderColor: nodeStyle.borderColor || 'inherit' }}></div>
            )}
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
            {shape === 'cylinder' && (
                <div className="cylinder-bottom" style={{ backgroundColor: nodeStyle.backgroundColor || 'inherit', borderColor: nodeStyle.borderColor || 'inherit' }}></div>
            )}
        </div>
    );
};

export default SystemNode;
