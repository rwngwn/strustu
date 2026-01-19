import React from 'react';
import { Handle, Position } from 'reactflow';
import { Database, Package } from 'lucide-react';

const ContainerNode = ({ data, selected }) => {
    const isDatabase = data.tags?.includes('Database');

    return (
        <div className={`c4-node c4-container ${isDatabase ? 'database' : ''} ${selected ? 'selected' : ''}`}>
            <Handle type="target" position={Position.Top} />

            <div className="c4-node-header">
                {isDatabase ? <Database size={16} /> : <Package size={16} />}
                <span className="c4-node-type">Container</span>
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

export default ContainerNode;
