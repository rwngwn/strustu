import React from 'react';
import { Handle, Position } from 'reactflow';

const PersonNode = ({ data, selected }) => {
    return (
        <div className={`c4-node c4-person ${selected ? 'selected' : ''}`}>
            <Handle type="target" position={Position.Top} />

            {/* Person silhouette shape */}
            <div className="c4-person-shape">
                <svg width="80" height="100" viewBox="0 0 80 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                    {/* Head */}
                    <circle cx="40" cy="20" r="15" fill="currentColor" opacity="0.9" />
                    {/* Body */}
                    <path
                        d="M 40 35 L 40 60 M 25 45 L 55 45 M 40 60 L 25 85 M 40 60 L 55 85"
                        stroke="currentColor"
                        strokeWidth="8"
                        strokeLinecap="round"
                        opacity="0.9"
                    />
                </svg>
            </div>

            <div className="c4-node-content">
                <div className="c4-node-label">{data.label}</div>
                {data.description && (
                    <div className="c4-node-description">{data.description}</div>
                )}
            </div>

            <Handle type="source" position={Position.Bottom} />
        </div>
    );
};

export default PersonNode;
