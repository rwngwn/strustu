import React from 'react';
import { Handle, Position } from 'reactflow';
import { Cpu } from 'lucide-react';

const ComponentNode = ({ data, selected }) => {
    return (
        <div className={`c4-node c4-component ${selected ? 'selected' : ''}`}>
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
        </div>
    );
};

export default ComponentNode;
