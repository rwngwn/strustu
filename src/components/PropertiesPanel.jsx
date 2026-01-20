import React from 'react';
import { Palette, Share2, Box } from 'lucide-react';
import { MarkerType } from 'reactflow';
import { DEFAULT_COLORS, PALETTE } from '../constants/colors';

const PropertiesPanel = ({
  selectedElement,
  setSelectedElement,
  edgeStyle,
  setEdgeStyle,
  viewPositions,
  setViewPositions,
  structure,
  viewIndex
}) => {
  if (!selectedElement) {
    return (
      <div className="section">
        <div className="section-title"><Palette size={12} /> Aesthetics</div>
        <div className="control-group">
          <div className="field">
            <span className="label">Primary Accent</span>
            <div className="color-input-wrapper">
              <div className="color-swatch" style={{ background: '#3b82f6' }}></div>
              <input className="input" style={{ flex: 1 }} defaultValue="#3b82f6" />
            </div>
          </div>
        </div>

        <div className="section" style={{ marginTop: '1rem' }}>
          <div className="section-title"><Share2 size={12} /> Global Relationship Style</div>
          <div className="control-group">
            <div className="field">
              <span className="label">Line Color</span>
              <div className="color-input-wrapper">
                <div className="color-swatch" style={{ background: edgeStyle.color }}></div>
                <input
                  className="input"
                  style={{ flex: 1 }}
                  value={edgeStyle.color}
                  onChange={(e) => setEdgeStyle(prev => ({ ...prev, color: e.target.value }))}
                />
              </div>
            </div>
            <div className="field">
              <span className="label">Label Color</span>
              <div className="color-input-wrapper">
                <div className="color-swatch" style={{ background: edgeStyle.labelColor }}></div>
                <input
                  className="input"
                  style={{ flex: 1 }}
                  value={edgeStyle.labelColor}
                  onChange={(e) => setEdgeStyle(prev => ({ ...prev, labelColor: e.target.value }))}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Element specific properties
  if (selectedElement.type === 'edge' || (selectedElement.data && selectedElement.data.source && selectedElement.data.target)) {
     // Edge logic
     return (
        <div className="section">
            <div className="section-title"><Share2 size={12} /> Relationship Style</div>
            <div className="control-group">
                <div style={{ fontSize: '12px', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                    <strong>{selectedElement.data?.label || 'Relationship'}</strong>
                </div>
                
                <div className="field">
                  <span className="label">Color</span>
                  <div className="color-input-wrapper">
                    <div className="color-swatch" style={{ background: viewPositions[structure.views[viewIndex]?.key || 'default']?.edges?.[selectedElement.data.data.sourceId + '->' + selectedElement.data.data.targetId]?.color || edgeStyle.color }}></div>
                    <input
                      className="input"
                      style={{ flex: 1 }}
                      value={viewPositions[structure.views[viewIndex]?.key || 'default']?.edges?.[selectedElement.data.data.sourceId + '->' + selectedElement.data.data.targetId]?.color || ''}
                      placeholder={edgeStyle.color}
                      onChange={(e) => {
                        const viewKey = structure.views[viewIndex]?.key || 'default';
                        const edgeKey = selectedElement.data.data.sourceId + '->' + selectedElement.data.data.targetId;
                        const currentViewData = viewPositions[viewKey] || { nodes: {}, edges: {} };
                        const updatedEdges = { ...currentViewData.edges };
                        updatedEdges[edgeKey] = { ...updatedEdges[edgeKey], color: e.target.value };
                        setViewPositions(prev => ({ ...prev, [viewKey]: { ...currentViewData, edges: updatedEdges } }));
                      }}
                    />
                  </div>
                </div>

                <div className="field">
                  <span className="label">Line Type</span>
                  <select
                    className="select"
                    value={viewPositions[structure.views[viewIndex]?.key || 'default']?.edges?.[selectedElement.data.data.sourceId + '->' + selectedElement.data.data.targetId]?.lineType || ''}
                    onChange={(e) => {
                      const viewKey = structure.views[viewIndex]?.key || 'default';
                      const edgeKey = selectedElement.data.data.sourceId + '->' + selectedElement.data.data.targetId;
                      const currentViewData = viewPositions[viewKey] || { nodes: {}, edges: {} };
                      const updatedEdges = { ...currentViewData.edges };
                      updatedEdges[edgeKey] = { ...updatedEdges[edgeKey], lineType: e.target.value || undefined };
                      setViewPositions(prev => ({ ...prev, [viewKey]: { ...currentViewData, edges: updatedEdges } }));
                    }}
                  >
                    <option value="">Default ({edgeStyle.lineType})</option>
                    <option value="normal">Normal</option>
                    <option value="dotted">Dotted</option>
                    <option value="dashed">Dashed</option>
                  </select>
                </div>

                <div className="field">
                   <span className="label">Thickness</span>
                   <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                     <input
                       type="range"
                       min="1" max="10" step="1"
                       style={{ flex: 1 }}
                       value={viewPositions[structure.views[viewIndex]?.key || 'default']?.edges?.[selectedElement.data.data.sourceId + '->' + selectedElement.data.data.targetId]?.thickness || 2}
                       onChange={(e) => {
                         const viewKey = structure.views[viewIndex]?.key || 'default';
                         const edgeKey = selectedElement.data.data.sourceId + '->' + selectedElement.data.data.targetId;
                         const currentViewData = viewPositions[viewKey] || { nodes: {}, edges: {} };
                         const updatedEdges = { ...currentViewData.edges };
                         updatedEdges[edgeKey] = { ...updatedEdges[edgeKey], thickness: parseInt(e.target.value) };
                         setViewPositions(prev => ({ ...prev, [viewKey]: { ...currentViewData, edges: updatedEdges } }));
                       }}
                     />
                     <input 
                        type="number"
                        className="input"
                        style={{ width: '50px', padding: '2px 4px' }}
                        min="1" max="20"
                        value={viewPositions[structure.views[viewIndex]?.key || 'default']?.edges?.[selectedElement.data.data.sourceId + '->' + selectedElement.data.data.targetId]?.thickness || 2}
                        onChange={(e) => {
                             const viewKey = structure.views[viewIndex]?.key || 'default';
                             const edgeKey = selectedElement.data.data.sourceId + '->' + selectedElement.data.data.targetId;
                             const currentViewData = viewPositions[viewKey] || { nodes: {}, edges: {} };
                             const updatedEdges = { ...currentViewData.edges };
                             updatedEdges[edgeKey] = { ...updatedEdges[edgeKey], thickness: parseInt(e.target.value) };
                             setViewPositions(prev => ({ ...prev, [viewKey]: { ...currentViewData, edges: updatedEdges } }));
                        }}
                     />
                   </div>
                </div>

                <div className="field">
                  <span className="label">Arrowhead Type</span>
                  <select
                    className="select"
                    value={viewPositions[structure.views[viewIndex]?.key || 'default']?.edges?.[selectedElement.data.data.sourceId + '->' + selectedElement.data.data.targetId]?.markerEnd?.type || 'arrowclosed'}
                    onChange={(e) => {
                      const viewKey = structure.views[viewIndex]?.key || 'default';
                      const edgeKey = selectedElement.data.data.sourceId + '->' + selectedElement.data.data.targetId;
                      const currentViewData = viewPositions[viewKey] || { nodes: {}, edges: {} };
                      const updatedEdges = { ...currentViewData.edges };
                      const currentMarker = updatedEdges[edgeKey]?.markerEnd || { width: 20, height: 20 };
                      updatedEdges[edgeKey] = {
                        ...updatedEdges[edgeKey],
                        markerEnd: { ...currentMarker, type: e.target.value }
                      };
                      setViewPositions(prev => ({ ...prev, [viewKey]: { ...currentViewData, edges: updatedEdges } }));
                    }}
                  >
                    <option value="arrow">Arrow (Open)</option>
                    <option value="arrowclosed">Arrow (Closed)</option>
                    <option value="circle">Circle</option>
                    <option value="diamond">Diamond</option>
                    <option value="none">None</option>
                  </select>
                </div>
                
                <button
                    className="btn btn-secondary"
                    style={{ marginTop: '0.5rem', justifyContent: 'center' }}
                    onClick={() => {
                        const viewKey = structure.views[viewIndex]?.key || 'default';
                        const edgeKey = selectedElement.data.data.sourceId + '->' + selectedElement.data.data.targetId;
                        const currentViewData = viewPositions[viewKey] || { nodes: {}, edges: {} };
                        const updatedEdges = { ...currentViewData.edges };
                        delete updatedEdges[edgeKey];
                        setViewPositions(prev => ({ ...prev, [viewKey]: { ...currentViewData, edges: updatedEdges } }));
                    }}
                >
                    Reset to Default
                </button>
            </div>
        </div>
     );
  }

  // Node properties
  return (
    <div className="section">
        <div className="section-title"><Box size={12} /> Element Properties</div>
        <div className="control-group">
        <div style={{ fontSize: '12px', color: 'var(--text-primary)' }}>
            <strong>Name:</strong> {selectedElement.data.name}
        </div>
        <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
            <strong>ID:</strong> {selectedElement.id}
        </div>

        <div className="field">
            <span className="label">Description</span>
            <textarea
            className="input"
            style={{ minHeight: '60px', resize: 'vertical' }}
            value={selectedElement.data.description || ''}
            onChange={(e) => {
                const viewKey = structure.views[viewIndex]?.key || 'default';
                const nodeName = selectedElement.data.name;
                const currentViewData = viewPositions[viewKey] || { nodes: {}, edges: {} };
                const updatedNodes = { ...currentViewData.nodes };
                updatedNodes[nodeName] = {
                ...updatedNodes[nodeName],
                description: e.target.value
                };
                setSelectedElement(prev => ({ ...prev, data: { ...prev.data, description: e.target.value } }));
                setViewPositions(prev => ({ ...prev, [viewKey]: { ...currentViewData, nodes: updatedNodes } }));
            }}
            />
        </div>

        <div className="field">
            <span className="label">Technology</span>
            <input
            className="input"
            value={selectedElement.data.technology || ''}
            onChange={(e) => {
                const viewKey = structure.views[viewIndex]?.key || 'default';
                const nodeName = selectedElement.data.name;
                const currentViewData = viewPositions[viewKey] || { nodes: {}, edges: {} };
                const updatedNodes = { ...currentViewData.nodes };
                updatedNodes[nodeName] = {
                ...updatedNodes[nodeName],
                technology: e.target.value
                };
                setSelectedElement(prev => ({ ...prev, data: { ...prev.data, technology: e.target.value } }));
                setViewPositions(prev => ({ ...prev, [viewKey]: { ...currentViewData, nodes: updatedNodes } }));
            }}
            />
        </div>

        <div className="field">
            <span className="label">Background Color</span>
            <div className="color-input-wrapper">
            <div
                className="color-swatch"
                style={{
                background: viewPositions[structure.views[viewIndex]?.key || 'default']?.nodes?.[selectedElement.data.name]?.style?.backgroundColor ||
                    (selectedElement.data.tags?.includes('Person') ? DEFAULT_COLORS.person :
                    selectedElement.data.tags?.includes('Container') ? DEFAULT_COLORS.container :
                        selectedElement.data.tags?.includes('Component') ? DEFAULT_COLORS.component :
                        DEFAULT_COLORS.system)
                }}
            ></div>
            <input
                className="input"
                style={{ flex: 1 }}
                value={viewPositions[structure.views[viewIndex]?.key || 'default']?.nodes?.[selectedElement.data.name]?.style?.backgroundColor || ''}
                placeholder={selectedElement.data.tags?.includes('Person') ? DEFAULT_COLORS.person :
                selectedElement.data.tags?.includes('Container') ? DEFAULT_COLORS.container :
                    selectedElement.data.tags?.includes('Component') ? DEFAULT_COLORS.component :
                    DEFAULT_COLORS.system}
                onChange={(e) => {
                const viewKey = structure.views[viewIndex]?.key || 'default';
                const nodeName = selectedElement.data.name;
                const currentViewData = viewPositions[viewKey] || { nodes: {}, edges: {} };
                const updatedNodes = { ...currentViewData.nodes };
                updatedNodes[nodeName] = {
                    ...updatedNodes[nodeName],
                    style: { ...updatedNodes[nodeName]?.style, backgroundColor: e.target.value }
                };
                setViewPositions(prev => ({ ...prev, [viewKey]: { ...currentViewData, nodes: updatedNodes } }));
                }}
            />
            </div>
            <div className="color-palette" style={{ display: 'flex', gap: '4px', marginTop: '4px', flexWrap: 'wrap' }}>
            {PALETTE.map(c => (
                <div
                key={c}
                className="palette-swatch"
                style={{ width: '16px', height: '16px', borderRadius: '4px', background: c, cursor: 'pointer', border: '1px solid var(--border)' }}
                onClick={() => {
                    const viewKey = structure.views[viewIndex]?.key || 'default';
                    const nodeName = selectedElement.data.name;
                    const currentViewData = viewPositions[viewKey] || { nodes: {}, edges: {} };
                    const updatedNodes = { ...currentViewData.nodes };
                    updatedNodes[nodeName] = {
                    ...updatedNodes[nodeName],
                    style: { ...updatedNodes[nodeName]?.style, backgroundColor: c }
                    };
                    setViewPositions(prev => ({ ...prev, [viewKey]: { ...currentViewData, nodes: updatedNodes } }));
                }}
                />
            ))}
            </div>
        </div>

        <div className="field">
            <span className="label">Border Color</span>
            <div className="color-input-wrapper">
             <div
                className="color-swatch"
                style={{
                background: viewPositions[structure.views[viewIndex]?.key || 'default']?.nodes?.[selectedElement.data.name]?.style?.borderColor ||
                    (selectedElement.data.tags?.includes('Database') ? (DEFAULT_COLORS?.database || '#8b5cf6') :
                        selectedElement.data.tags?.includes('Existing System') ? (DEFAULT_COLORS?.existing || '#64748b') :
                        (DEFAULT_COLORS?.[selectedElement.data.type] || DEFAULT_COLORS?.system || '#1168bd'))
                }}
            ></div>
            <input
                className="input"
                style={{ flex: 1 }}
                value={viewPositions[structure.views[viewIndex]?.key || 'default']?.nodes?.[selectedElement.data.name]?.style?.borderColor || ''}
                onChange={(e) => {
                const viewKey = structure.views[viewIndex]?.key || 'default';
                const nodeName = selectedElement.data.name;
                const currentViewData = viewPositions[viewKey] || { nodes: {}, edges: {} };
                const updatedNodes = { ...currentViewData.nodes };
                updatedNodes[nodeName] = {
                    ...updatedNodes[nodeName],
                    style: { ...updatedNodes[nodeName]?.style, borderColor: e.target.value }
                };
                setViewPositions(prev => ({ ...prev, [viewKey]: { ...currentViewData, nodes: updatedNodes } }));
                }}
            />
            </div>
            <div className="color-palette" style={{ display: 'flex', gap: '4px', marginTop: '4px', flexWrap: 'wrap' }}>
            {(PALETTE || []).map(c => (
                <div
                key={c}
                className="palette-swatch"
                style={{ width: '16px', height: '16px', borderRadius: '4px', background: c, cursor: 'pointer', border: '1px solid var(--border)' }}
                onClick={() => {
                    const viewKey = structure.views[viewIndex]?.key || 'default';
                    const nodeName = selectedElement.data.name;
                    const currentViewData = viewPositions[viewKey] || { nodes: {}, edges: {} };
                    const updatedNodes = { ...currentViewData.nodes };
                    updatedNodes[nodeName] = {
                    ...updatedNodes[nodeName],
                    style: { ...updatedNodes[nodeName]?.style, borderColor: c }
                    };
                    setViewPositions(prev => ({ ...prev, [viewKey]: { ...currentViewData, nodes: updatedNodes } }));
                }}
                />
            ))}
            </div>
        </div>

        <div className="field">
            <span className="label">Shape</span>
            <select
            className="select"
            value={viewPositions[structure.views[viewIndex]?.key || 'default']?.nodes?.[selectedElement.data.name]?.style?.shape || ''}
            onChange={(e) => {
                const viewKey = structure.views[viewIndex]?.key || 'default';
                const nodeName = selectedElement.data.name;
                const currentViewData = viewPositions[viewKey] || { nodes: {}, edges: {} };
                const updatedNodes = { ...currentViewData.nodes };
                updatedNodes[nodeName] = {
                ...updatedNodes[nodeName],
                style: { ...updatedNodes[nodeName]?.style, shape: e.target.value || undefined }
                };
                setViewPositions(prev => ({ ...prev, [viewKey]: { ...currentViewData, nodes: updatedNodes } }));
            }}
            >
            <option value="">Default</option>
            <option value="rectangle">Rectangle</option>
            <option value="rounded-rectangle">Rounded Rectangle</option>
            <option value="cylinder">Cylinder</option>
            </select>
        </div>
        
        <div className="field">
            <span className="label">Text Color</span>
            <div className="color-input-wrapper">
             <div
                className="color-swatch"
                style={{
                  background: viewPositions[structure.views[viewIndex]?.key || 'default']?.nodes?.[selectedElement.data.name]?.style?.color || '#ffffff'
                }}
              ></div>
              <input
                className="input"
                style={{ flex: 1 }}
                value={viewPositions[structure.views[viewIndex]?.key || 'default']?.nodes?.[selectedElement.data.name]?.style?.color || ''}
                placeholder="#ffffff"
                onChange={(e) => {
                  const viewKey = structure.views[viewIndex]?.key || 'default';
                  const nodeName = selectedElement.data.name;
                  const currentViewData = viewPositions[viewKey] || { nodes: {}, edges: {} };
                  const updatedNodes = { ...currentViewData.nodes };
                  updatedNodes[nodeName] = {
                    ...updatedNodes[nodeName],
                    style: { ...updatedNodes[nodeName]?.style, color: e.target.value }
                  };
                  setViewPositions(prev => ({ ...prev, [viewKey]: { ...currentViewData, nodes: updatedNodes } }));
                }}
              />
            </div>
        </div>

        <div className="field">
            <span className="label">Border Style</span>
            <select
            className="select"
            value={viewPositions[structure.views[viewIndex]?.key || 'default']?.nodes?.[selectedElement.data.name]?.style?.borderStyle || ''}
            onChange={(e) => {
                const viewKey = structure.views[viewIndex]?.key || 'default';
                const nodeName = selectedElement.data.name;
                const currentViewData = viewPositions[viewKey] || { nodes: {}, edges: {} };
                const updatedNodes = { ...currentViewData.nodes };
                updatedNodes[nodeName] = {
                ...updatedNodes[nodeName],
                style: { ...updatedNodes[nodeName]?.style, borderStyle: e.target.value || undefined }
                };
                setViewPositions(prev => ({ ...prev, [viewKey]: { ...currentViewData, nodes: updatedNodes } }));
            }}
            >
            <option value="">Default</option>
            <option value="solid">Solid</option>
            <option value="dashed">Dashed</option>
            <option value="dotted">Dotted</option>
            </select>
        </div>

        <div className="field">
            <span className="label">Border Width</span>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <input
                type="range"
                min="1" max="10" step="1"
                style={{ flex: 1 }}
                value={viewPositions[structure.views[viewIndex]?.key || 'default']?.nodes?.[selectedElement.data.name]?.style?.borderWidth || 2}
                onChange={(e) => {
                const viewKey = structure.views[viewIndex]?.key || 'default';
                const nodeName = selectedElement.data.name;
                const currentViewData = viewPositions[viewKey] || { nodes: {}, edges: {} };
                const updatedNodes = { ...currentViewData.nodes };
                updatedNodes[nodeName] = {
                    ...updatedNodes[nodeName],
                    style: { ...updatedNodes[nodeName]?.style, borderWidth: parseInt(e.target.value) }
                };
                setViewPositions(prev => ({ ...prev, [viewKey]: { ...currentViewData, nodes: updatedNodes } }));
                }}
            />
            <input
                type="number"
                className="input"
                style={{ width: '50px', padding: '2px 4px' }}
                min="1" max="20"
                value={viewPositions[structure.views[viewIndex]?.key || 'default']?.nodes?.[selectedElement.data.name]?.style?.borderWidth || 2}
                onChange={(e) => {
                const viewKey = structure.views[viewIndex]?.key || 'default';
                const nodeName = selectedElement.data.name;
                const currentViewData = viewPositions[viewKey] || { nodes: {}, edges: {} };
                const updatedNodes = { ...currentViewData.nodes };
                updatedNodes[nodeName] = {
                    ...updatedNodes[nodeName],
                    style: { ...updatedNodes[nodeName]?.style, borderWidth: parseInt(e.target.value) || 2 }
                };
                setViewPositions(prev => ({ ...prev, [viewKey]: { ...currentViewData, nodes: updatedNodes } }));
                }}
            />
            </div>
        </div>

        <button
            className="btn btn-secondary"
            style={{ marginTop: '0.5rem', justifyContent: 'center' }}
            onClick={() => {
            const viewKey = structure.views[viewIndex]?.key || 'default';
            const nodeName = selectedElement.data.name;
            const currentViewData = viewPositions[viewKey] || { nodes: {}, edges: {} };
            const updatedNodes = { ...currentViewData.nodes };
            if (updatedNodes[nodeName]) {
                const { style: _style, ...rest } = updatedNodes[nodeName];
                updatedNodes[nodeName] = rest;
            }
            setViewPositions(prev => ({ ...prev, [viewKey]: { ...currentViewData, nodes: updatedNodes } }));
            }}
        >
            Reset Style
        </button>

        <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '1rem' }}>
            Drag the element to update its position.
        </p>
        </div>
    </div>
  );
};

export default PropertiesPanel;
