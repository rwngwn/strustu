import React from 'react';
import { Handle, Position } from 'reactflow';

const GroupNode = ({ data, selected }) => {
    const nodeStyle = data.style || {};
    const shape = nodeStyle.shape || 'rectangle';

    return (
        <div
            className={`c4-group-node ${data.type || 'group'} ${shape} ${selected ? 'selected' : ''}`}
            style={{
                background: nodeStyle.backgroundColor,
                borderColor: nodeStyle.borderColor,
                color: nodeStyle.color,
                borderStyle: nodeStyle.borderStyle,
                borderWidth: nodeStyle.borderWidth ? `${nodeStyle.borderWidth}px` : undefined,
                borderRadius: shape === 'rounded-rectangle' ? '12px' : shape === 'cylinder' ? '0' : '4px'
            }}
        >
            {shape === 'cylinder' && (
                <div className="cylinder-top" style={{ backgroundColor: nodeStyle.backgroundColor || 'inherit', borderColor: nodeStyle.borderColor || 'inherit' }}></div>
            )}
            <div className="c4-group-label" style={{ color: nodeStyle.color }}>
                <span className="c4-group-type-label">[{data.type?.toUpperCase() || 'GROUP'}]</span>
                <span className="c4-group-name-label">{data.label}</span>
            </div>
            {data.description && (
                <div className="c4-node-description" style={{ marginBottom: '1rem', opacity: 0.7 }}>{data.description}</div>
            )}

            {/* Groups usually don't need handles, but we add them for flexible connections if needed */}
            <Handle type="target" position={Position.Top} style={{ visibility: 'hidden' }} />
            <Handle type="source" position={Position.Bottom} style={{ visibility: 'hidden' }} />
            {shape === 'cylinder' && (
                <div className="cylinder-bottom" style={{ backgroundColor: nodeStyle.backgroundColor || 'inherit', borderColor: nodeStyle.borderColor || 'inherit' }}></div>
            )}
        </div>
    );
};

export default GroupNode;
