import React from 'react';
import { Handle, Position } from 'reactflow';
import { Cpu } from 'lucide-react';

const ComponentNode = ({ data, selected }) => {
    const nodeStyle = data.style || {};
    const shape = nodeStyle.shape || 'rounded-rectangle';

    return (
        <div
            className={`c4-node c4-component ${shape} ${selected ? 'selected' : ''}`}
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
                <Cpu size={14} />
                <span className="c4-node-type">Component</span>
            </div>

            <div className="c4-node-content">
                <div className="c4-node-label">{data.label}</div>
                {data.description && (
                    <div className="c4-node-description">{data.description}</div>
                )}
                {data.technology && (
                    <div className="c4-node-technology">[{data.technology}]</div>
                )}
            </div>

            <Handle type="source" position={Position.Bottom} />
            {shape === 'cylinder' && (
                <div className="cylinder-bottom" style={{ backgroundColor: nodeStyle.backgroundColor || 'inherit', borderColor: nodeStyle.borderColor || 'inherit' }}></div>
            )}
        </div>
    );
};

export default ComponentNode;
