import React, { useState, useEffect, useRef } from 'react';
import Editor from '@monaco-editor/react';
import {
  Share2,
  Download,
  Layers,
  Maximize2,
  Folder,
  FileCode,
  Box,
  Palette,
  Layout as LayoutIcon,
  Settings2,
  AlertCircle,
  Sun,
  Moon,
  ChevronDown,
  ChevronRight,
  Monitor,
  Database,
  Users,
  Cpu,
  Zap,
  Eye,
  EyeOff,
  PanelLeftClose,
  PanelRightClose,
  ChevronLeft,
  Upload
} from 'lucide-react';
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  useReactFlow,
  MarkerType
} from 'reactflow';
import 'reactflow/dist/style.css';

import { DEFAULT_DSL } from './services/kroki';
import { parseDSLStructure } from './services/parser';
import { parsePositionsFromDSL, updateDSLWithPositions, updateDSLWithReparenting } from './services/beads';
import { dslToReactFlow, applyAutoLayout, applyManualPositions, calculateGroupBounds, NODE_WIDTH, NODE_HEIGHT, GROUP_PADDING } from './services/c4Renderer';

// Import custom node types
import PersonNode from './components/nodes/PersonNode';
import SystemNode from './components/nodes/SystemNode';
import ContainerNode from './components/nodes/ContainerNode';
import ComponentNode from './components/nodes/ComponentNode';
import GroupNode from './components/nodes/GroupNode';

const nodeTypes = {
  person: PersonNode,
  system: SystemNode,
  container: ContainerNode,
  component: ComponentNode,
  group: GroupNode
};

import initialPositions from './data/positions.json';
import { DEFAULT_COLORS, PALETTE } from './constants/colors';


function App() {
  const [dsl, setDsl] = useState(DEFAULT_DSL);
  const [isCompiling, setIsCompiling] = useState(false);
  const [viewIndex, setViewIndex] = useState(0);
  const [theme, setTheme] = useState('dark');
  const [structure, setStructure] = useState({ people: [], systems: [], containers: [], components: [], views: [] });
  const [expandedSections, setExpandedSections] = useState({ views: true, people: true, systems: true, containers: true, components: true });
  const [showExplorer, setShowExplorer] = useState(true);
  const [showEditor, setShowEditor] = useState(true);
  const [showPreview, setShowPreview] = useState(true);
  const [showModifiers, setShowModifiers] = useState(true);
  const [isPositionMode, setIsPositionMode] = useState(false);
  const [positions, setPositions] = useState({});
  const [viewPositions, setViewPositions] = useState(() => {
    const saved = localStorage.getItem('c4edit_positions');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse saved positions', e);
      }
    }
    return initialPositions || {};
  });
  const [showJsonEditor, setShowJsonEditor] = useState(false);
  const [selectedElement, setSelectedElement] = useState(null); // { id, type: 'node' | 'edge', data }
  const [edgeStyle, setEdgeStyle] = useState({
    color: '#94a3b8',
    labelColor: '#94a3b8',
    fontSize: 11,
    lineType: 'dashed'
  });

  const [presentationMode, setPresentationMode] = useState({ active: false, stepIndex: 0 });

  // React Flow state
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const { getIntersectingNodes, project } = useReactFlow();

  const editorRef = useRef(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Reset presentation mode when switching views
  useEffect(() => {
    setPresentationMode({ active: false, stepIndex: 0 });
  }, [viewIndex]);

  // Auto-save to LocalStorage
  useEffect(() => {
    localStorage.setItem('c4edit_positions', JSON.stringify(viewPositions));
  }, [viewPositions]);

  // No longer parsing positions from DSL comments
  // Initial position parsing is now driven by the layout logic below

  const skipNextCompileOverlay = useRef(false);

  // 1. Parse DSL Structure (Expensive, only when DSL text changes)
  useEffect(() => {
    const handler = setTimeout(() => {
      if (!skipNextCompileOverlay.current) {
        setIsCompiling(true);
      }

      const newStructure = parseDSLStructure(dsl);
      setStructure(newStructure);
      prevDsl.current = dsl;

      setIsCompiling(false);
      skipNextCompileOverlay.current = false;
    }, 500);

    return () => clearTimeout(handler);
  }, [dsl]);

  const prevDsl = useRef('');

  // 2. Generate React Flow nodes/edges (Fast, when Structure, View, or Positions change)
  useEffect(() => {
    if (!structure.views) return;
    const currentViewKey = structure.views[viewIndex]?.key || 'default';

    // Migrate old flat format to new { nodes, edges } format
    const currentViewData = viewPositions[currentViewKey] || { nodes: {}, edges: {} };
    const normalizedViewData = currentViewData.nodes ? currentViewData : { nodes: currentViewData, edges: {} };

    let { nodes: newNodes, edges: newEdges } = dslToReactFlow(structure, normalizedViewData, viewIndex, edgeStyle, presentationMode);

    // Bootstrap positions if not present AND we have elements to work with
    const hasElements = structure.people.length > 0 || structure.systems.length > 0;
    if (Object.keys(normalizedViewData.nodes).length === 0 && hasElements && newNodes.length > 0) {
      newNodes = applyAutoLayout(newNodes, newEdges, 'LR');

      const bootstrappedPos = {};
      newNodes.forEach(n => {
        if (n.data && n.data.name) {
          bootstrappedPos[n.data.name] = { x: Math.round(n.position.x), y: Math.round(n.position.y) };
        }
      });

      if (Object.keys(bootstrappedPos).length > 0) {
        const updatedViewData = { nodes: bootstrappedPos, edges: normalizedViewData.edges || {} };
        setViewPositions(prev => ({ ...prev, [currentViewKey]: updatedViewData }));
        setPositions(bootstrappedPos);
      }
    } else {
      setPositions(normalizedViewData.nodes);
    }

    // Clear selection if element no longer exists
    if (selectedElement) {
      if (selectedElement.type === 'node') {
        if (!newNodes.find(n => n.id === selectedElement.id)) setSelectedElement(null);
      } else if (selectedElement.type === 'edge') {
        if (!newEdges.find(e => e.id === selectedElement.id)) setSelectedElement(null);
      }
    }

    // Apply current positions
    newNodes = applyManualPositions(newNodes, viewPositions[currentViewKey] || {});

    setNodes(newNodes);
    setEdges(newEdges);
  }, [structure, viewIndex, viewPositions, presentationMode, edgeStyle]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  const navigateToLine = (line) => {
    if (editorRef.current) {
      editorRef.current.revealLineInCenter(line);
      editorRef.current.setPosition({ lineNumber: line, column: 1 });
      editorRef.current.focus();
    }
  };

  const toggleSection = (section) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  // Handle node drag - update parent bounds in real-time
  const onNodeDrag = (event, node) => {
    if (!node.parentNode && !nodes.some(n => n.parentNode === node.id)) return;

    setNodes((nds) => {
      const bounds = {};
      const padding = GROUP_PADDING;

      // Calculate active bounds for all parents based on current child positions
      nds.map(n => n.id === node.id ? node : n).forEach((n) => {
        if (n.parentNode) {
          const pId = n.parentNode;
          if (!bounds[pId]) bounds[pId] = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
          bounds[pId].minX = Math.min(bounds[pId].minX, n.position.x);
          bounds[pId].minY = Math.min(bounds[pId].minY, n.position.y);
          bounds[pId].maxX = Math.max(bounds[pId].maxX, n.position.x + (n.width || NODE_WIDTH));
          bounds[pId].maxY = Math.max(bounds[pId].maxY, n.position.y + (n.height || NODE_HEIGHT));
        }
      });

      // Adjust group sizes and handle expansion (top, left as well as bottom, right)
      const stage1 = nds.map((n) => {
        const target = n.id === node.id ? node : n;
        if (target.type === 'group' && bounds[target.id]) {
          const b = bounds[target.id];
          const newWidth = Math.max(b.maxX - b.minX + padding * 2, NODE_WIDTH + padding * 2);
          const newHeight = Math.max(b.maxY - b.minY + padding * 2, NODE_HEIGHT + padding * 2);

          // Shift detection: align with calculateGroupBounds logic in c4Renderer
          const shiftX = b.minX - padding;
          const shiftY = b.minY - padding;

          return {
            ...target,
            width: newWidth,
            height: newHeight,
            style: { ...target.style, width: newWidth, height: newHeight },
            position: {
              x: target.position.x + shiftX,
              y: target.position.y + shiftY
            },
            data: { ...target.data, shiftX, shiftY }
          };
        }
        return target;
      });

      // Compensate children for parent shifts
      return stage1.map(n => {
        if (n.parentNode) {
          const parent = stage1.find(p => p.id === n.parentNode);
          if (parent && parent.data && (parent.data.shiftX || parent.data.shiftY)) {
            return {
              ...n,
              position: {
                x: n.position.x - (parent.data.shiftX || 0),
                y: n.position.y - (parent.data.shiftY || 0)
              }
            };
          }
        }
        return n;
      });
    });
  };

  // Handle node drag end - update JSON Positions
  const onNodeDragStop = (event, node) => {
    const currentViewKey = structure.views[viewIndex]?.key || 'default';

    setNodes((nds) => {
      const currentViewData = viewPositions[currentViewKey] || { nodes: {}, edges: {} };
      const normalizedViewData = currentViewData.nodes ? currentViewData : { nodes: currentViewData, edges: {} };
      const updatedNodes = { ...normalizedViewData.nodes };

      // Freeze all current node positions into viewPositions
      nds.forEach(n => {
        if (n.data && n.data.name) {
          updatedNodes[n.data.name] = {
            ...updatedNodes[n.data.name],
            x: Math.round(n.position.x),
            y: Math.round(n.position.y)
          };
        }
      });

      const updatedViewData = { ...normalizedViewData, nodes: updatedNodes };
      setViewPositions(prev => ({ ...prev, [currentViewKey]: updatedViewData }));
      return nds;
    });
  };

  const onNodeClick = (_, node) => {
    setSelectedElement({ id: node.id, type: 'node', data: node.data });
  };

  const onEdgeClick = (_, edge) => {
    setSelectedElement({ id: edge.id, type: 'edge', data: edge });
  };

  const onPaneClick = () => {
    setSelectedElement(null);
  };

  const handleSavePositions = () => {
    const dataStr = JSON.stringify(viewPositions, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);

    const exportFileDefaultName = 'positions.json';

    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  const handleLoadPositions = (event) => {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const json = JSON.parse(e.target.result);
          setViewPositions(json);
        } catch (err) {
          console.error('Failed to parse loaded positions', err);
          alert('Failed to load positions: Invalid JSON');
        }
      };
      reader.readAsText(file);
    }
  };

  const togglePositionMode = () => {
    setIsPositionMode(!isPositionMode);
  };

  return (
    <div className="app">
      <header className="header">
        <div className="header-logo" onClick={() => window.location.reload()} style={{ cursor: 'pointer' }}>
          <div className="logo-icon">
            <Layers size={18} strokeWidth={3} />
          </div>
          <span>Structurizr Studio</span>
        </div>

        <div className="header-actions">
          <button
            className={`btn ${!showExplorer ? 'btn-secondary' : ''}`}
            onClick={() => setShowExplorer(!showExplorer)}
            title="Toggle Explorer"
          >
            {showExplorer ? <PanelLeftClose size={15} /> : <Eye size={15} />}
            Explorer
          </button>
          <button
            className={`btn ${!showEditor ? 'btn-secondary' : ''}`}
            onClick={() => setShowEditor(!showEditor)}
            title="Toggle Editor"
          >
            {showEditor ? <FileCode size={15} /> : <Eye size={15} />}
            Editor
          </button>
          <button
            className={`btn ${!showModifiers ? 'btn-secondary' : ''}`}
            onClick={() => setShowModifiers(!showModifiers)}
            title="Toggle Modifiers"
          >
            {showModifiers ? <PanelRightClose size={15} /> : <Eye size={15} />}
            Modifiers
          </button>
          <button
            className={`btn ${!showPreview ? 'btn-secondary' : ''}`}
            onClick={() => setShowPreview(!showPreview)}
            title="Toggle Preview"
          >
            {showPreview ? <Monitor size={15} /> : <Eye size={15} />}
            Preview
          </button>
          <button className="btn" onClick={toggleTheme}>
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            {theme === 'dark' ? 'Light' : 'Dark'}
          </button>
          <button
            className={`btn ${showJsonEditor ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setShowJsonEditor(!showJsonEditor)}
            title="Toggle JSON Data"
          >
            <Box size={15} />
            Data
          </button>
          <button
            className={`btn ${isPositionMode ? 'btn-danger' : 'btn-secondary'}`}
            onClick={togglePositionMode}
          >
            <Settings2 size={15} />
            {isPositionMode ? 'Stop Positioning' : 'Positions'}
          </button>
          <button className="btn btn-primary"><Maximize2 size={15} /> Present</button>
        </div>
      </header>

      <main className="main">
        {/* Advanced Sidebar Left */}
        {showExplorer && (
          <aside className="panel panel-left" style={{ width: '280px' }}>
            <div className="panel-header">Explorer</div>
            <div className="scroll-area" style={{ padding: '0.5rem' }}>

              {/* Views Section */}
              <div className="section" style={{ marginBottom: '1rem' }}>
                <div className="section-title" onClick={() => toggleSection('views')} style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><LayoutIcon size={12} /> Views</span>
                  {expandedSections.views ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                </div>
                {expandedSections.views && (
                  <div style={{ marginLeft: '0.5rem' }}>
                    {structure.views.map((v, i) => (
                      <div
                        key={i}
                        className={`file-item ${viewIndex === i ? 'active' : ''}`}
                        onClick={() => { setViewIndex(i); navigateToLine(v.line); }}
                      >
                        <Monitor size={14} /> {v.key}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* People Section */}
              <div className="section" style={{ marginBottom: '1rem' }}>
                <div className="section-title" onClick={() => toggleSection('people')} style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Users size={12} /> People</span>
                  {expandedSections.people ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                </div>
                {expandedSections.people && (
                  <div style={{ marginLeft: '0.5rem' }}>
                    {structure.people.map((p, i) => (
                      <div
                        key={i}
                        className={`file-item ${selectedElement?.data?.name === p.name ? 'active' : ''}`}
                        onClick={() => {
                          navigateToLine(p.line);
                          const node = nodes.find(n => n.data.name === p.name);
                          if (node) setSelectedElement({ id: node.id, type: 'node', data: node.data });
                        }}
                      >
                        <Users size={14} /> {p.name}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Systems Section */}
              <div className="section" style={{ marginBottom: '1rem' }}>
                <div className="section-title" onClick={() => toggleSection('systems')} style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Box size={12} /> Systems</span>
                  {expandedSections.systems ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                </div>
                {expandedSections.systems && (
                  <div style={{ marginLeft: '0.5rem' }}>
                    {structure.systems.map((s, i) => (
                      <div
                        key={i}
                        className={`file-item ${selectedElement?.data?.name === s.name ? 'active' : ''}`}
                        onClick={() => {
                          navigateToLine(s.line);
                          const node = nodes.find(n => n.data.name === s.name);
                          if (node) setSelectedElement({ id: node.id, type: 'node', data: node.data });
                        }}
                      >
                        <Cpu size={14} /> {s.name}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Containers Section */}
              <div className="section" style={{ marginBottom: '1rem' }}>
                <div className="section-title" onClick={() => toggleSection('containers')} style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Database size={12} /> Containers</span>
                  {expandedSections.containers ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                </div>
                {expandedSections.containers && (
                  <div style={{ marginLeft: '0.5rem' }}>
                    {structure.containers.map((c, i) => (
                      <div
                        key={i}
                        className={`file-item ${selectedElement?.data?.name === c.name ? 'active' : ''}`}
                        onClick={() => {
                          navigateToLine(c.line);
                          const node = nodes.find(n => n.data.name === c.name);
                          if (node) setSelectedElement({ id: node.id, type: 'node', data: node.data });
                        }}
                      >
                        <Database size={14} /> {c.name}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Components Section */}
              <div className="section" style={{ marginBottom: '1rem' }}>
                <div className="section-title" onClick={() => toggleSection('components')} style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Zap size={12} /> Components</span>
                  {expandedSections.components ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                </div>
                {expandedSections.components && (
                  <div style={{ marginLeft: '0.5rem' }}>
                    {structure.components.map((c, i) => (
                      <div
                        key={i}
                        className={`file-item ${selectedElement?.data?.name === c.name ? 'active' : ''}`}
                        onClick={() => {
                          navigateToLine(c.line);
                          const node = nodes.find(n => n.data.name === c.name);
                          if (node) setSelectedElement({ id: node.id, type: 'node', data: node.data });
                        }}
                      >
                        <Cpu size={14} /> {c.name}
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>
          </aside>
        )}

        {/* Editor Area */}
        {showEditor && (
          <section className="editor-container">
            <div className="editor-toolbar">
              <div className="status" style={{ flex: 1 }}>
                <div className={`status-dot ${isCompiling ? 'compiling' : ''}`}></div>
                {isCompiling ? 'Synchronizing...' : 'Live Model'}
              </div>
            </div>

            <div className="editor-split">
              <div className="editor-partition">
                <div className="editor-label-overlay">DSL</div>
                <Editor
                  height="100%"
                  defaultLanguage="javascript"
                  theme={theme === 'dark' ? 'vs-dark' : 'light'}
                  value={dsl}
                  onMount={(editor) => { editorRef.current = editor; }}
                  onChange={(value) => setDsl(value || '')}
                  options={{
                    minimap: { enabled: false },
                    fontSize: 13,
                    fontFamily: "'JetBrains Mono', monospace",
                    padding: { top: 30 },
                    lineNumbers: 'on',
                    glyphMargin: false,
                    folding: true,
                    lineDecorationsWidth: 10,
                    lineNumbersMinChars: 3,
                    scrollbar: {
                      vertical: 'hidden',
                      horizontal: 'hidden'
                    }
                  }}
                />
              </div>

              {showJsonEditor && (
                <>
                  <div className="editor-divider"></div>
                  <div className="editor-partition">
                    <div className="editor-toolbar-overlay">
                      <div className="editor-label-overlay">Positions (JSON)</div>
                      <div style={{ display: 'flex', gap: '4px' }}>
                        <button className="icon-btn" onClick={() => document.getElementById('load-positions').click()} title="Load positions.json">
                          <Upload size={14} />
                        </button>
                        <input
                          type="file"
                          id="load-positions"
                          style={{ display: 'none' }}
                          accept=".json"
                          onChange={handleLoadPositions}
                        />
                        <button className="icon-btn" onClick={handleSavePositions} title="Download/Save positions.json">
                          <Download size={14} />
                        </button>
                      </div>
                    </div>
                    <Editor
                      height="100%"
                      defaultLanguage="json"
                      theme={theme === 'dark' ? 'vs-dark' : 'light'}
                      value={JSON.stringify(viewPositions, null, 2)}
                      onChange={(value) => {
                        try {
                          setViewPositions(JSON.parse(value));
                        } catch {
                          // Ignore invalid JSON while typing
                        }
                      }}
                      options={{
                        minimap: { enabled: false },
                        fontSize: 12,
                        fontFamily: "'JetBrains Mono', monospace",
                        padding: { top: 30 },
                        lineNumbers: 'off',
                        folding: true,
                        scrollbar: {
                          vertical: 'hidden',
                          horizontal: 'hidden'
                        }
                      }}
                    />
                  </div>
                </>
              )}
            </div>
          </section>
        )}


        {/* Preview Area */}
        {showPreview && (
          <section className="preview-container">
            <div className="preview-toolbar">
              <div className="status" style={{ color: 'var(--text-primary)', fontWeight: 600, flex: 1 }}>
                {structure.views[viewIndex] ? structure.views[viewIndex].key : 'Preview'}
              </div>

              {structure.views[viewIndex]?.type === 'dynamic' && (
                <button
                  className={`btn ${presentationMode.active ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setPresentationMode(prev => ({ active: !prev.active, stepIndex: 0 }))}
                  title="Toggle Presentation Mode"
                >
                  <Monitor size={14} /> Present
                </button>
              )}
            </div>
            <div className="react-flow-wrapper" style={{ height: 'calc(100% - 60px)' }}>
              {/* Presentation Mode Controls */}
              {presentationMode.active && structure.views[viewIndex]?.type === 'dynamic' && (
                <div className="presentation-controls">
                  <div className="step-counter">
                    Step {presentationMode.stepIndex + 1} / {structure.views[viewIndex]?.steps?.length || 0}
                  </div>
                  <div className="control-buttons">
                    <button
                      className="btn btn-secondary"
                      disabled={presentationMode.stepIndex === 0}
                      onClick={() => setPresentationMode(prev => ({ ...prev, stepIndex: Math.max(0, prev.stepIndex - 1) }))}
                    >
                      <ChevronLeft size={16} /> Previous
                    </button>
                    <button
                      className="btn btn-primary"
                      disabled={presentationMode.stepIndex >= (structure.views[viewIndex]?.steps?.length || 0) - 1}
                      onClick={() => setPresentationMode(prev => ({ ...prev, stepIndex: Math.min((structure.views[viewIndex]?.steps?.length || 0) - 1, prev.stepIndex + 1) }))}
                    >
                      Next <ChevronRight size={16} />
                    </button>
                    <button
                      className="btn btn-danger"
                      onClick={() => setPresentationMode({ active: false, stepIndex: 0 })}
                    >
                      Exit
                    </button>
                  </div>
                  <div className="step-description">
                    {structure.views[viewIndex]?.steps?.[presentationMode.stepIndex]?.description}
                  </div>
                </div>
              )}

              <ReactFlow
                nodes={nodes}
                edges={edges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onNodeDrag={onNodeDrag}
                onNodeDragStop={onNodeDragStop}
                onNodeClick={onNodeClick}
                onEdgeClick={onEdgeClick}
                onPaneClick={onPaneClick}
                nodeTypes={nodeTypes}
                nodesDraggable={isPositionMode}
                nodesConnectable={false}
                elementsSelectable={true}
                fitView
                fitViewOptions={{ padding: 0.2 }}
                minZoom={0.1}
                maxZoom={2}
              >
                <Background color={theme === 'dark' ? '#2a2f3a' : '#e2e8f0'} gap={16} />
                <Controls />
                {isPositionMode && (
                  <div className="mode-badge">Position Mode</div>
                )}
              </ReactFlow>
              {isCompiling && (
                <div className="compile-overlay">
                  <div className="spinner"></div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Modifier Area */}
        {showModifiers && (
          <aside className="panel panel-right">
            <div className="panel-header">Diagram Modifiers</div>
            <div className="scroll-area">
              {!selectedElement ? (
                <>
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
                  </div>

                  <div className="section">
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
                      <div className="field">
                        <span className="label">Font Size</span>
                        <input
                          type="number"
                          className="input"
                          value={edgeStyle.fontSize}
                          onChange={(e) => setEdgeStyle(prev => ({ ...prev, fontSize: parseInt(e.target.value) || 11 }))}
                        />
                      </div>
                      <div className="field">
                        <span className="label">Line Type</span>
                        <select
                          className="select"
                          value={edgeStyle.lineType}
                          onChange={(e) => setEdgeStyle(prev => ({ ...prev, lineType: e.target.value }))}
                        >
                          <option value="normal">Normal</option>
                          <option value="dotted">Dotted</option>
                          <option value="dashed">Dashed</option>
                        </select>
                      </div>
                    </div>
                    <div style={{ padding: '0 1rem 1rem', fontSize: '11px', color: 'var(--text-muted)' }}>
                      Click on a relationship to style it individually.
                    </div>
                  </div>
                </>
              ) : selectedElement.type === 'edge' ? (
                <div className="section">
                  <div className="section-title"><Share2 size={12} /> Relationship Style</div>
                  <div className="control-group">
                    <div style={{ fontSize: '12px', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                      <strong>ID:</strong> {selectedElement.id}
                    </div>
                    <div className="field">
                      <span className="label">Color</span>
                      <div className="color-input-wrapper">
                        <div
                          className="color-swatch"
                          style={{
                            background: viewPositions[structure.views[viewIndex]?.key || 'default']?.edges?.[selectedElement.data.data.sourceId + '->' + selectedElement.data.data.targetId]?.color || edgeStyle.color
                          }}
                        ></div>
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
                      <div className="color-palette" style={{ display: 'flex', gap: '4px', marginTop: '4px', flexWrap: 'wrap' }}>
                        {PALETTE.map(c => (
                          <div
                            key={c}
                            className="palette-swatch"
                            style={{ width: '16px', height: '16px', borderRadius: '4px', background: c, cursor: 'pointer', border: '1px solid var(--border)' }}
                            onClick={() => {
                              const viewKey = structure.views[viewIndex]?.key || 'default';
                              const edgeKey = selectedElement.data.data.sourceId + '->' + selectedElement.data.data.targetId;
                              const currentViewData = viewPositions[viewKey] || { nodes: {}, edges: {} };
                              const updatedEdges = { ...currentViewData.edges };
                              updatedEdges[edgeKey] = { ...updatedEdges[edgeKey], color: c };
                              setViewPositions(prev => ({ ...prev, [viewKey]: { ...currentViewData, edges: updatedEdges } }));
                            }}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="field">
                      <span className="label">Label Color</span>
                      <div className="color-input-wrapper">
                        <div
                          className="color-swatch"
                          style={{
                            background: viewPositions[structure.views[viewIndex]?.key || 'default']?.edges?.[selectedElement.data.data.sourceId + '->' + selectedElement.data.data.targetId]?.labelColor || edgeStyle.labelColor
                          }}
                        ></div>
                        <input
                          className="input"
                          style={{ flex: 1 }}
                          value={viewPositions[structure.views[viewIndex]?.key || 'default']?.edges?.[selectedElement.data.data.sourceId + '->' + selectedElement.data.data.targetId]?.labelColor || ''}
                          placeholder={edgeStyle.labelColor}
                          onChange={(e) => {
                            const viewKey = structure.views[viewIndex]?.key || 'default';
                            const edgeKey = selectedElement.data.data.sourceId + '->' + selectedElement.data.data.targetId;
                            const currentViewData = viewPositions[viewKey] || { nodes: {}, edges: {} };
                            const updatedEdges = { ...currentViewData.edges };
                            updatedEdges[edgeKey] = { ...updatedEdges[edgeKey], labelColor: e.target.value };
                            setViewPositions(prev => ({ ...prev, [viewKey]: { ...currentViewData, edges: updatedEdges } }));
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
                              const edgeKey = selectedElement.data.data.sourceId + '->' + selectedElement.data.data.targetId;
                              const currentViewData = viewPositions[viewKey] || { nodes: {}, edges: {} };
                              const updatedEdges = { ...currentViewData.edges };
                              updatedEdges[edgeKey] = { ...updatedEdges[edgeKey], labelColor: c };
                              setViewPositions(prev => ({ ...prev, [viewKey]: { ...currentViewData, edges: updatedEdges } }));
                            }}
                          />
                        ))}
                      </div>
                    </div>
                    <div className="field">
                      <span className="label">Font Size</span>
                      <input
                        type="number"
                        className="input"
                        value={viewPositions[structure.views[viewIndex]?.key || 'default']?.edges?.[selectedElement.data.data.sourceId + '->' + selectedElement.data.data.targetId]?.fontSize || ''}
                        placeholder={edgeStyle.fontSize}
                        onChange={(e) => {
                          const viewKey = structure.views[viewIndex]?.key || 'default';
                          const edgeKey = selectedElement.data.data.sourceId + '->' + selectedElement.data.data.targetId;
                          const currentViewData = viewPositions[viewKey] || { nodes: {}, edges: {} };
                          const updatedEdges = { ...currentViewData.edges };
                          updatedEdges[edgeKey] = { ...updatedEdges[edgeKey], fontSize: parseInt(e.target.value) || undefined };
                          setViewPositions(prev => ({ ...prev, [viewKey]: { ...currentViewData, edges: updatedEdges } }));
                        }}
                      />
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
                          min="1"
                          max="10"
                          step="1"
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
                          min="1"
                          max="20"
                          value={viewPositions[structure.views[viewIndex]?.key || 'default']?.edges?.[selectedElement.data.data.sourceId + '->' + selectedElement.data.data.targetId]?.thickness || 2}
                          onChange={(e) => {
                            const viewKey = structure.views[viewIndex]?.key || 'default';
                            const edgeKey = selectedElement.data.data.sourceId + '->' + selectedElement.data.data.targetId;
                            const currentViewData = viewPositions[viewKey] || { nodes: {}, edges: {} };
                            const updatedEdges = { ...currentViewData.edges };
                            updatedEdges[edgeKey] = { ...updatedEdges[edgeKey], thickness: parseInt(e.target.value) || 2 };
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
                    <div className="field">
                      <span className="label">Arrowhead Size ({viewPositions[structure.views[viewIndex]?.key || 'default']?.edges?.[selectedElement.data.data.sourceId + '->' + selectedElement.data.data.targetId]?.markerEnd?.width || 20})</span>
                      <input
                        type="range"
                        min="5"
                        max="50"
                        step="1"
                        className="input"
                        value={viewPositions[structure.views[viewIndex]?.key || 'default']?.edges?.[selectedElement.data.data.sourceId + '->' + selectedElement.data.data.targetId]?.markerEnd?.width || 20}
                        onChange={(e) => {
                          const viewKey = structure.views[viewIndex]?.key || 'default';
                          const edgeKey = selectedElement.data.data.sourceId + '->' + selectedElement.data.data.targetId;
                          const currentViewData = viewPositions[viewKey] || { nodes: {}, edges: {} };
                          const updatedEdges = { ...currentViewData.edges };
                          const currentMarker = updatedEdges[edgeKey]?.markerEnd || { type: MarkerType.ArrowClosed };
                          const size = parseInt(e.target.value);
                          updatedEdges[edgeKey] = {
                            ...updatedEdges[edgeKey],
                            markerEnd: { ...currentMarker, width: size, height: size }
                          };
                          setViewPositions(prev => ({ ...prev, [viewKey]: { ...currentViewData, edges: updatedEdges } }));
                        }}
                      />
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
              ) : (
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
                              (selectedElement.data.tags?.includes('Database') ? (DEFAULT_COLORS?.database || '#8b5cf6') :
                                selectedElement.data.tags?.includes('Existing System') ? (DEFAULT_COLORS?.existing || '#64748b') :
                                  (DEFAULT_COLORS?.[selectedElement.data.type] || DEFAULT_COLORS?.system || '#1168bd'))
                          }}
                        ></div>
                        <input
                          className="input"
                          style={{ flex: 1 }}
                          value={viewPositions[structure.views[viewIndex]?.key || 'default']?.nodes?.[selectedElement.data.name]?.style?.backgroundColor || ''}
                          placeholder={selectedElement.data.tags?.includes('Database') ? (DEFAULT_COLORS?.database || '#8b5cf6') :
                            selectedElement.data.tags?.includes('Existing System') ? (DEFAULT_COLORS?.existing || '#64748b') :
                              (DEFAULT_COLORS?.[selectedElement.data.type] || DEFAULT_COLORS?.system || '#1168bd')}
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
                          placeholder={selectedElement.data.tags?.includes('Database') ? (DEFAULT_COLORS?.database || '#8b5cf6') :
                            selectedElement.data.tags?.includes('Existing System') ? (DEFAULT_COLORS?.existing || '#64748b') :
                              (DEFAULT_COLORS?.[selectedElement.data.type] || DEFAULT_COLORS?.system || '#1168bd')}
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
                                style: { ...updatedNodes[nodeName]?.style, color: c }
                              };
                              setViewPositions(prev => ({ ...prev, [viewKey]: { ...currentViewData, nodes: updatedNodes } }));
                            }}
                          />
                        ))}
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
                          min="1"
                          max="10"
                          step="1"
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
                          min="1"
                          max="20"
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
              )}
            </div>
          </aside>
        )}
      </main>
    </div >
  );
}

export default App;
