import React from 'react';
import { Handle, Position } from 'reactflow';

const GroupNode = ({ data, selected }) => {
    return (
        <div className={`c4-group-node ${data.type || 'group'} ${selected ? 'selected' : ''}`}>
            <div className="c4-group-label">
                <span className="c4-group-type-label">[{data.type?.toUpperCase() || 'GROUP'}]</span>
                <span className="c4-group-name-label">{data.label}</span>
            </div>
            {data.description && (
                <div className="c4-node-description" style={{ marginBottom: '1rem', opacity: 0.7 }}>{data.description}</div>
            )}

            {/* Groups usually don't need handles, but we add them for flexible connections if needed */}
            <Handle type="target" position={Position.Top} style={{ visibility: 'hidden' }} />
            <Handle type="source" position={Position.Bottom} style={{ visibility: 'hidden' }} />
        </div>
    );
};

export default GroupNode;
