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
  PanelRightClose
} from 'lucide-react';
import { getKrokiUrl, DEFAULT_DSL } from './services/kroki';
import { parseDSLStructure } from './services/parser';
import { injectThemeStyles } from './services/themeInjector';
import { parsePositionsFromDSL, updateDSLWithPositions } from './services/beads';

function App() {
  const [dsl, setDsl] = useState(DEFAULT_DSL);
  const [diagramUrl, setDiagramUrl] = useState('');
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
  const [draggingBead, setDraggingBead] = useState(null);

  const editorRef = useRef(null);
  const previewRef = useRef(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Initial load: parse positions from DSL
  useEffect(() => {
    const initialPositions = parsePositionsFromDSL(dsl);
    setPositions(initialPositions);
  }, []);

  useEffect(() => {
    const handler = setTimeout(() => {
      setIsCompiling(true);
      // Inject theme-specific styles into the DSL
      const themedDsl = injectThemeStyles(dsl, theme);
      const url = getKrokiUrl(themedDsl);
      const newStructure = parseDSLStructure(dsl);
      setStructure(newStructure);

      if (url && newStructure.views[viewIndex]) {
        const viewKey = newStructure.views[viewIndex].key;
        setDiagramUrl(`${url}?view-key=${encodeURIComponent(viewKey)}`);
      } else if (url) {
        setDiagramUrl(url);
      } else {
        setDiagramUrl('');
      }
      setTimeout(() => setIsCompiling(false), 300);
    }, 1000);

    return () => clearTimeout(handler);
  }, [dsl, viewIndex, theme]);

  useEffect(() => {
    // Inject theme-specific styles into the DSL
    const themedDsl = injectThemeStyles(dsl, theme);
    const url = getKrokiUrl(themedDsl);
    if (url && structure.views[viewIndex]) {
      const viewKey = structure.views[viewIndex].key;
      setDiagramUrl(`${url}?view-key=${encodeURIComponent(viewKey)}`);
    } else if (url) {
      setDiagramUrl(url);
    }
  }, [viewIndex, theme, dsl, structure]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  const handleBeadDragStart = (id, e) => {
    e.preventDefault();
    setDraggingBead(id);
  };

  const handleMouseMove = (e) => {
    if (!draggingBead || !previewRef.current) return;

    const rect = previewRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    setPositions(prev => ({
      ...prev,
      [draggingBead]: { x: Math.round(x), y: Math.round(y) }
    }));
  };

  const handleMouseUp = () => {
    if (draggingBead) {
      const updatedDsl = updateDSLWithPositions(dsl, positions);
      setDsl(updatedDsl);
      setDraggingBead(null);
    }
  };

  const togglePositionMode = () => {
    setIsPositionMode(!isPositionMode);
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
          <button
            className={`btn ${isPositionMode ? 'btn-active' : ''}`}
            onClick={togglePositionMode}
            title="Toggle Position Mode (Beads)"
          >
            <Zap size={15} color={isPositionMode ? 'var(--accent)' : 'currentColor'} />
            Beads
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
                      <div key={i} className="file-item" onClick={() => navigateToLine(p.line)}>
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
                      <div key={i} className="file-item" onClick={() => navigateToLine(s.line)}>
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
                      <div key={i} className="file-item" onClick={() => navigateToLine(c.line)}>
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
                      <div key={i} className="file-item" onClick={() => navigateToLine(c.line)}>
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
            <div style={{ flex: 1 }}>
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
                  padding: { top: 20 },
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
          </section>
        )}


        {/* Preview Area */}
        {showPreview && (
          <section className="preview-container">
            <div className="preview-toolbar">
              <div className="status" style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                {structure.views[viewIndex] ? structure.views[viewIndex].key : 'Preview'}
              </div>
            </div>
            <div
              className={`preview-content ${isPositionMode ? 'position-active' : ''}`}
              ref={previewRef}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              style={{
                backgroundColor: theme === 'dark' ? '#0f1115' : '#f8fafc',
                position: 'relative'
              }}
            >
              {isPositionMode && <div className="mode-badge">Position Mode</div>}

              {diagramUrl ? (
                <>
                  <img
                    key={diagramUrl}
                    src={diagramUrl}
                    alt="C4 Diagram"
                    style={{
                      padding: '2rem',
                      borderRadius: 'var(--radius-md)',
                      boxShadow: theme === 'dark'
                        ? '0 20px 50px rgba(0, 0, 0, 0.8)'
                        : '0 10px 30px rgba(0, 0, 0, 0.1)',
                      border: theme === 'dark'
                        ? '1px solid rgba(255, 255, 255, 0.1)'
                        : '1px solid rgba(0, 0, 0, 0.05)'
                    }}
                  />

                  {isPositionMode && (
                    <div className="preview-overlay">
                      {/* Render beads for known elements */}
                      {[...structure.systems, ...structure.containers, ...structure.components].map((el, i) => {
                        const pos = positions[el.id] || { x: 100 + (i * 20), y: 100 + (i * 20) };
                        return (
                          <div
                            key={el.id}
                            className="bead"
                            style={{ left: pos.x, top: pos.y }}
                            onMouseDown={(e) => handleBeadDragStart(el.id, e)}
                          >
                            <div className="bead-label">{el.name}</div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              ) : (
                <div className="status">
                  <AlertCircle size={20} />
                  <span>Enter DSL to render diagram</span>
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
            </div>
          </aside>
        )}
      </main>
    </div>
  );
}

export default App;
