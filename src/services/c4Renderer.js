import dagre from 'dagre';
import { MarkerType } from 'reactflow';
import { slugify } from './parser';

/**
 * Shared styling for Group nodes
 */
export const GROUP_STYLE = {
    backgroundColor: 'rgba(0,0,0,0.05)',
    border: '2px dashed #94a3b8',
    borderRadius: '12px'
};

export const NODE_WIDTH = 280;
export const NODE_HEIGHT = 160;
export const GROUP_PADDING = 80;

/**
 * Calculate parent bounds based on visible children positions.
 * Returns information needed to resize parents and shift children to maintain absolute positions.
 */
export const calculateGroupBounds = (nodes) => {
    const parentToChildren = {};
    nodes.forEach(node => {
        if (node.parentNode) {
            if (!parentToChildren[node.parentNode]) parentToChildren[node.parentNode] = [];
            parentToChildren[node.parentNode].push(node);
        }
    });

    const results = {};
    Object.keys(parentToChildren).forEach(pid => {
        const children = parentToChildren[pid];
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

        children.forEach(child => {
            minX = Math.min(minX, child.position.x);
            minY = Math.min(minY, child.position.y);
            maxX = Math.max(maxX, child.position.x + (child.width || NODE_WIDTH));
            maxY = Math.max(maxY, child.position.y + (child.height || NODE_HEIGHT));
        });

        // The goal is to have children starting at (GROUP_PADDING, GROUP_PADDING) 
        // relative to the parent. Any deviation requires a parent shift.
        const shiftX = minX - GROUP_PADDING;
        const shiftY = minY - GROUP_PADDING;

        results[pid] = {
            width: (maxX - minX) + GROUP_PADDING * 2,
            height: (maxY - minY) + GROUP_PADDING * 2,
            shiftX,
            shiftY
        };
    });

    return results;
};

/**
 * Convert DSL structure to React Flow nodes and edges
 */
export const dslToReactFlow = (structure, finalPositions, viewIndex = 0, edgeStyle = {}, presentationMode = { active: false, stepIndex: 0 }) => {
    // Re-map positions argument to handle both old/new patterns in callers
    const positions = finalPositions?.nodes ? finalPositions : { nodes: finalPositions || {}, edges: {} };
    const {
        color = '#94a3b8',
        labelColor = '#94a3b8',
        fontSize = 11,
        lineType = 'normal'
    } = edgeStyle;

    const currentView = structure.views[viewIndex] || { type: 'systemcontext', includes: ['*'], excludes: [] };

    // Helper to check presentation visibility (only for dynamic views in presentation mode)
    const isElementInPresentationStep = (element) => {
        if (!presentationMode.active || currentView.type !== 'dynamic') return true;
        const currentStep = currentView.steps?.[presentationMode.stepIndex];
        if (!currentStep) return false;

        console.log('[Presentation] Checking element:', element.name, 'against step:', currentStep.source, '->', currentStep.target);

        const stepSourceSlug = slugify(currentStep.source);
        const stepTargetSlug = slugify(currentStep.target);

        // Element IDs might include type suffixes e.g. "spa_container"
        // We need to check if the element matches source or target

        // Direct name/baseId match
        if (element.name === currentStep.source || element.name === currentStep.target) return true;
        if (element.baseId === stepSourceSlug || element.baseId === stepTargetSlug) return true;



        return false;
    };

    const getDashArray = (type) => {
        if (type === 'dotted') return '2, 2';
        if (type === 'dashed') return '10, 5';
        return undefined;
    };

    const strokeDasharray = getDashArray(lineType);

    const viewType = currentView.type;
    const viewTarget = currentView.target;
    const targetBaseId = slugify(viewTarget);

    const includes = currentView.includes || [];
    const excludes = currentView.excludes || [];
    const hasIncludeAll = includes.includes('*');

    const allElements = [
        ...(structure.groups || []).map(e => ({ ...e, c4Type: 'group' })),
        ...structure.people.map(e => ({ ...e, c4Type: 'person' })),
        ...structure.systems.map(e => ({ ...e, c4Type: 'system' })),
        ...structure.containers.map(e => ({ ...e, c4Type: 'container' })),
        ...structure.components.map(e => ({ ...e, c4Type: 'component' }))
    ];

    const nodes = [];
    const edges = [];
    const visibleIds = new Set();
    const relationships = structure.relationships || [];

    // 1. Initial visibility based on view type and 'include *'
    if (hasIncludeAll || includes.length === 0) {
        if (viewType === 'systemcontext' || !viewTarget) {
            // Standard Structurizr behavior for System Context include *:
            // Show all software systems and people
            allElements.forEach(el => {
                if (el.c4Type === 'system' || el.c4Type === 'person' || (el.c4Type === 'group' && el.type === 'enterprise')) {
                    visibleIds.add(el.id);
                }
            });

            // Ensure the target system is visible even if it's not a 'system' (unlikely but safe)
            if (viewTarget) {
                const targetEl = allElements.find(el => el.baseId === targetBaseId || el.name === viewTarget || el.id === viewTarget);
                if (targetEl) visibleIds.add(targetEl.id);
            }
        } else if (viewType === 'container') {
            // All containers of the target system
            const targetSystem = allElements.find(el => (el.baseId === targetBaseId || el.id === targetBaseId + '_system' || el.id === viewTarget) && el.c4Type === 'system');

            if (targetSystem) {
                allElements.forEach(el => {
                    if (el.c4Type === 'container' && (el.parentId === targetSystem.id)) {
                        visibleIds.add(el.id);
                    }
                    if (el.c4Type === 'person') visibleIds.add(el.id);
                });

                // Software systems that have relationships with these containers
                relationships.forEach(rel => {
                    const sourceEl = allElements.find(el => el.baseId === rel.source || el.name === rel.source || el.id === rel.source);
                    const targetEl = allElements.find(el => el.baseId === rel.target || el.name === rel.target || el.id === rel.target);

                    if (sourceEl && targetEl) {
                        const sourceVisible = visibleIds.has(sourceEl.id);
                        const targetVisible = visibleIds.has(targetEl.id);

                        if (sourceVisible && targetEl.c4Type === 'system' && targetEl.baseId !== targetBaseId) visibleIds.add(targetEl.id);
                        if (targetVisible && sourceEl.c4Type === 'system' && sourceEl.baseId !== targetBaseId) visibleIds.add(sourceEl.id);
                    }
                });
            } else {
                // Fallback: show everything if target not found
                allElements.forEach(el => visibleIds.add(el.id));
            }
        } else if (viewType === 'component') {
            // All components of the target container
            const targetContainer = allElements.find(el => (el.baseId === targetBaseId || el.id === targetBaseId + '_container' || el.id === viewTarget) && el.c4Type === 'container');

            if (targetContainer) {
                const parentSystemId = targetContainer.parentId;

                allElements.forEach(el => {
                    if (el.c4Type === 'component' && el.parentId === targetContainer.id) {
                        visibleIds.add(el.id);
                    }
                    if (el.c4Type === 'person') visibleIds.add(el.id);

                    // Include other containers of the same parent system
                    if (el.c4Type === 'container' && el.id !== targetContainer.id && el.parentId === parentSystemId) {
                        visibleIds.add(el.id);
                    }
                });

                // Support neighboring systems/containers that have relationships with these components
                relationships.forEach(rel => {
                    const sourceEl = allElements.find(el => el.baseId === rel.source || el.name === rel.source || el.id === rel.source);
                    const targetEl = allElements.find(el => el.baseId === rel.target || el.name === rel.target || el.id === rel.target);

                    if (sourceEl && targetEl) {
                        const sourceVisible = visibleIds.has(sourceEl.id);
                        const targetVisible = visibleIds.has(targetEl.id);

                        if (sourceVisible && (targetEl.c4Type === 'system' || targetEl.c4Type === 'container') && !visibleIds.has(targetEl.id)) {
                            visibleIds.add(targetEl.id);
                        }
                        if (targetVisible && (sourceEl.c4Type === 'system' || sourceEl.c4Type === 'container') && !visibleIds.has(sourceEl.id)) {
                            visibleIds.add(sourceEl.id);
                        }
                    }
                });
            } else {
                // Fallback: show everything if target not found
                allElements.forEach(el => visibleIds.add(el.id));
            }
        }
    }

    // 2. Specific inclusions (including dynamic view steps)
    if (viewType === 'dynamic') {
        const steps = currentView.steps || [];
        steps.forEach(step => {
            const stepSourceSlug = slugify(step.source);
            const stepTargetSlug = slugify(step.target);

            const matches = allElements.filter(el =>
                el.baseId === stepSourceSlug ||
                el.name === step.source ||
                el.id === step.source ||
                el.id === stepSourceSlug + '_' + el.c4Type ||

                el.baseId === stepTargetSlug ||
                el.name === step.target ||
                el.id === step.target ||
                el.id === stepTargetSlug + '_' + el.c4Type
            );
            matches.forEach(m => visibleIds.add(m.id));
        });
    }

    includes.forEach(inc => {
        if (inc === '*') return;
        const matches = allElements.filter(el => el.baseId === inc || el.name === inc || el.id === inc || el.id === slugify(inc) + '_' + el.c4Type);
        matches.forEach(m => visibleIds.add(m.id));
    });

    // 3. Specific exclusions
    excludes.forEach(exc => {
        const matches = allElements.filter(el => el.baseId === exc || el.name === exc || el.id === exc || el.id === slugify(exc) + '_' + el.c4Type);
        matches.forEach(m => visibleIds.delete(m.id));
    });

    // 4. Boundary/Parent Visibility Logic
    let changed = true;
    while (changed) {
        changed = false;
        allElements.forEach(el => {
            if (visibleIds.has(el.id) && el.parentId && !visibleIds.has(el.parentId)) {
                visibleIds.add(el.parentId);
                changed = true;
            }
        });
    }

    // 5. Create final React Flow nodes
    allElements.forEach(el => {
        if (!visibleIds.has(el.id)) return;

        const nodeId = el.id;
        const type = el.c4Type;
        const nodePosData = positions.nodes?.[el.name] || {};
        const pos = nodePosData.x !== undefined ? nodePosData : { x: 0, y: 0 };
        const customStyle = nodePosData.style || {};

        const hasVisibleChildren = allElements.some(child => child.parentId === nodeId && visibleIds.has(child.id));

        // Presentation Mode Logic for Nodes
        // Don't grey out nodes - just highlight the active ones
        const isActiveNode = presentationMode.active && viewType === 'dynamic' && isElementInPresentationStep(el);

        const style = { ...customStyle };
        if (isActiveNode) {
            // Highlight active nodes with blue border and glow
            style.boxShadow = '0 0 0 6px rgba(59, 130, 246, 0.8), 0 0 30px rgba(59, 130, 246, 0.6)';
            style.borderWidth = '4px';
            style.borderColor = '#3b82f6';
            style.borderStyle = 'solid';
            style.zIndex = 10;
        }
        // All other nodes remain normal - no greying out

        nodes.push({
            id: nodeId,
            type: hasVisibleChildren ? 'group' : type,
            position: pos,
            data: {
                label: el.name,
                description: nodePosData.description !== undefined ? nodePosData.description : (el.description || ''),
                technology: nodePosData.technology !== undefined ? nodePosData.technology : (el.technology || ''),
                tags: el.tags || [],
                name: el.name,
                baseId: el.baseId,
                type: type,
                style: style
            },
            width: NODE_WIDTH,
            height: NODE_HEIGHT,
            style: { zIndex: isActiveNode ? 10 : 1 } // Active nodes pop to top
        });

        if (el.parentId && visibleIds.has(el.parentId)) {
            const lastNode = nodes[nodes.length - 1];
            lastNode.parentNode = el.parentId;
        }
    });


    // 6. Filter and Create edges
    if (viewType === 'dynamic') {
        const steps = currentView.steps || [];
        steps.forEach((step, index) => {
            const stepSourceSlug = slugify(step.source);
            const stepTargetSlug = slugify(step.target);

            const sourceNode = nodes.find(n =>
                n.data.baseId === stepSourceSlug ||
                n.data.name === step.source ||
                n.id === step.source ||
                n.id === stepSourceSlug + '_' + n.data.type
            );
            const targetNode = nodes.find(n =>
                n.data.baseId === stepTargetSlug ||
                n.data.name === step.target ||
                n.id === step.target ||
                n.id === stepTargetSlug + '_' + n.data.type
            );

            if (sourceNode && targetNode) {
                const edgeKey = `${sourceNode.id}->${targetNode.id}`;
                const specificStyle = (positions.edges && positions.edges[edgeKey]) || {};

                // Presentation Mode Logic for Edges
                const isCurrentStep = presentationMode.active && index === presentationMode.stepIndex;
                const isPastStep = presentationMode.active && index < presentationMode.stepIndex;
                const isFutureStep = presentationMode.active && index > presentationMode.stepIndex;

                let finalColor = specificStyle.color || color;
                if (isFutureStep) {
                    // Future steps are hidden
                    finalColor = '#e2e8f0';
                } else if (isCurrentStep) {
                    // Current step: bright blue
                    finalColor = '#3b82f6';
                }
                // Past steps keep their normal color

                const finalLabelColor = isFutureStep ? '#cbd5e1' : (specificStyle.labelColor || labelColor);
                const finalFontSize = specificStyle.fontSize || fontSize;
                const finalLineType = specificStyle.lineType || lineType;
                const finalDashArray = getDashArray(finalLineType);
                const finalThickness = isCurrentStep ? 4 : (specificStyle.thickness || 3);
                const getMarkerType = (type) => {
                    if (type === 'none') return null;
                    if (type === 'arrow') return MarkerType.Arrow;
                    if (type === 'arrowclosed') return MarkerType.ArrowClosed;
                    if (type === 'circle') return MarkerType.Circle;
                    if (type === 'diamond') return MarkerType.Diamond;
                    return MarkerType.ArrowClosed;
                };

                const markerTypeString = specificStyle.markerEnd?.type || 'arrowclosed';
                const markerType = getMarkerType(markerTypeString);

                const markerEnd = markerType ? {
                    type: markerType,
                    width: 20,
                    height: 20,
                    color: finalColor,
                    ...(specificStyle.markerEnd || {})
                } : undefined;

                edges.push({
                    id: `step-${index}-${sourceNode.id}-${targetNode.id}`,
                    source: sourceNode.id,
                    target: targetNode.id,
                    sourceHandle: 'source',
                    targetHandle: 'target',
                    label: `${index + 1}. ${step.description}`,
                    type: 'default',
                    animated: isCurrentStep, // Only animate current step
                    style: {
                        stroke: finalColor,
                        strokeWidth: finalThickness,
                        strokeDasharray: finalDashArray,
                        opacity: isFutureStep ? 0 : 1, // Hide future, show past and current
                        zIndex: isCurrentStep ? 20 : 0
                    },
                    labelStyle: { fill: finalLabelColor, fontSize: finalFontSize + 2, fontWeight: 'bold', opacity: isFutureStep ? 0 : 1 },
                    labelBgStyle: { fill: 'var(--bg-primary)', fillOpacity: isFutureStep ? 0 : 0.8 },
                    markerEnd,
                    data: { sourceId: sourceNode.id, targetId: targetNode.id }
                });
            }
        });
    } else {
        relationships.forEach((rel, index) => {
            const findVisibleAncestor = (idOrName) => {
                const slug = slugify(idOrName);
                const el = allElements.find(e =>
                    e.baseId === slug ||
                    e.name === idOrName ||
                    e.id === idOrName ||
                    e.id === slug + '_' + e.c4Type
                );
                if (!el) return null;

                if (visibleIds.has(el.id)) {
                    const node = nodes.find(n => n.id === el.id);
                    // If it's a group with visible children, we should probably keep looking for a leaf
                    // but in C4, you can have rels between groups.
                    // Structurizr promoted rels usually go to the leaf if possible.
                    return node;
                }

                let curr = el;
                while (curr && curr.parentId) {
                    if (visibleIds.has(curr.parentId)) {
                        return nodes.find(n => n.id === curr.parentId);
                    }
                    curr = allElements.find(e => e.id === curr.parentId);
                }
                return null;
            };

            const sourceNode = findVisibleAncestor(rel.source);
            const targetNode = findVisibleAncestor(rel.target);

            if (sourceNode && targetNode && sourceNode.id !== targetNode.id) {
                const edgeKey = `${sourceNode.id}->${targetNode.id}`;
                const existingEdge = edges.find(e => e.source === sourceNode.id && e.target === targetNode.id);

                if (existingEdge) {
                    if (rel.description && !existingEdge.label.includes(rel.description)) {
                        existingEdge.label += `, ${rel.description}`;
                    }
                } else {
                    const specificStyle = (positions.edges && positions.edges[edgeKey]) || {};

                    const finalColor = specificStyle.color || color;
                    const finalLabelColor = specificStyle.labelColor || labelColor;
                    const finalFontSize = specificStyle.fontSize || fontSize;
                    const finalLineType = specificStyle.lineType || lineType;
                    const finalDashArray = getDashArray(finalLineType);
                    const finalThickness = specificStyle.thickness || 2;
                    const getMarkerType = (type) => {
                        if (type === 'none') return null;
                        if (type === 'arrow') return MarkerType.Arrow;
                        if (type === 'arrowclosed') return MarkerType.ArrowClosed;
                        if (type === 'circle') return MarkerType.Circle;
                        if (type === 'diamond') return MarkerType.Diamond;
                        return MarkerType.ArrowClosed;
                    };

                    const markerType = getMarkerType(specificStyle.markerEnd?.type || 'arrowclosed');
                    const markerEnd = markerType ? (specificStyle.markerEnd ? {
                        ...specificStyle.markerEnd,
                        type: markerType,
                        color: specificStyle.markerEnd.color || finalColor
                    } : {
                        type: MarkerType.ArrowClosed,
                        width: 20,
                        height: 20,
                        color: finalColor
                    }) : undefined;

                    edges.push({
                        id: `e${index}-${sourceNode.id}-${targetNode.id}`,
                        source: sourceNode.id,
                        target: targetNode.id,
                        sourceHandle: 'source',
                        targetHandle: 'target',
                        label: rel.description || '',
                        type: 'smoothstep',
                        animated: false,
                        style: { stroke: finalColor, strokeWidth: finalThickness, strokeDasharray: finalDashArray },
                        labelStyle: { fill: finalLabelColor, fontSize: finalFontSize },
                        labelBgStyle: { fill: 'transparent' },
                        markerEnd,
                        data: { sourceId: sourceNode.id, targetId: targetNode.id }
                    });
                }
            }
        });
    }

    return { nodes, edges };
};

/**
 * Extract relationships from structure
 */
const extractRelationships = (structure) => {
    return structure.relationships || [];
};

/**
 * Apply Dagre auto-layout to nodes (supporting compound/parent-child nodes)
 */
export const applyAutoLayout = (nodes, edges, direction = 'LR') => {
    const dagreGraph = new dagre.graphlib.Graph({ compound: true });
    dagreGraph.setDefaultEdgeLabel(() => ({}));

    dagreGraph.setGraph({
        rankdir: direction,
        nodesep: 100,
        edgesep: 80,
        ranksep: 200,
        marginx: 100,
        marginy: 100,
    });

    // 1. Add all nodes to dagre
    nodes.forEach((node) => {
        if (!node.id) return;
        dagreGraph.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
    });

    // 2. Set parents with cycle detection
    const parentMap = new Map();
    nodes.forEach(n => { if (n.parentNode) parentMap.set(n.id, n.parentNode); });

    const detectCycle = (startId) => {
        let curr = startId;
        const visited = new Set();
        while (curr && parentMap.has(curr)) {
            if (visited.has(curr)) return true;
            visited.add(curr);
            curr = parentMap.get(curr);
        }
        return false;
    };

    nodes.forEach((node) => {
        if (node.parentNode) {
            try {
                if (dagreGraph.hasNode(node.parentNode) && dagreGraph.hasNode(node.id)) {
                    if (!detectCycle(node.id)) {
                        dagreGraph.setParent(node.id, node.parentNode);
                    }
                }
            } catch (e) {
                console.error(`[Layout] Error setting parent for ${node.id}:`, e);
            }
        }
    });

    // 3. Add edges with safety
    const edgeSet = new Set();
    edges.forEach((edge) => {
        if (dagreGraph.hasNode(edge.source) && dagreGraph.hasNode(edge.target)) {
            const edgeKey = `${edge.source}-${edge.target}`;
            if (edge.source !== edge.target && !edgeSet.has(edgeKey)) {
                dagreGraph.setEdge(edge.source, edge.target);
                edgeSet.add(edgeKey);
            }
        }
    });

    // 4. Run layout with error handling
    try {
        dagre.layout(dagreGraph);
    } catch (err) {
        // --- FALLBACK: Try flat layout if compound failed ---
        const flatGraph = new dagre.graphlib.Graph();
        flatGraph.setGraph({ rankdir: direction, nodesep: 100, ranksep: 200 });
        flatGraph.setDefaultEdgeLabel(() => ({}));

        nodes.forEach(n => flatGraph.setNode(n.id, { width: NODE_WIDTH, height: NODE_HEIGHT }));
        edges.forEach(e => {
            if (flatGraph.hasNode(e.source) && flatGraph.hasNode(e.target)) {
                flatGraph.setEdge(e.source, e.target);
            }
        });

        try {
            dagre.layout(flatGraph);
            // If flat worked, apply those positions
            return nodes.map(node => {
                const dn = flatGraph.node(node.id);
                // In flat fallback, we don't handle relative nesting well, 
                // so we just give absolute positions and let React Flow try to resolve.
                // React Flow's relative positioning will be broken though.
                return {
                    ...node,
                    position: { x: dn.x - NODE_WIDTH / 2, y: dn.y - NODE_HEIGHT / 2 }
                };
            });
        } catch (err2) {
            return nodes.map((n, i) => ({ ...n, position: { x: i * 100, y: i * 80 } }));
        }
    }

    // 5. Calculate parent sizes to encompass children
    // Nodes in dagre are in absolute space. We'll convert them.
    const parentBounds = {};
    nodes.forEach(node => {
        if (node.parentNode) {
            const dn = dagreGraph.node(node.id);
            const pid = node.parentNode;
            if (!parentBounds[pid]) {
                parentBounds[pid] = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
            }
            const b = parentBounds[pid];
            b.minX = Math.min(b.minX, dn.x - NODE_WIDTH / 2);
            b.minY = Math.min(b.minY, dn.y - NODE_HEIGHT / 2);
            b.maxX = Math.max(b.maxX, dn.x + NODE_WIDTH / 2);
            b.maxY = Math.max(b.maxY, dn.y + NODE_HEIGHT / 2);
        }
    });

    // 6. Apply positions and sizes back to nodes
    return nodes.map((node) => {
        const dn = dagreGraph.node(node.id);
        const isParent = nodes.some(n => n.parentNode === node.id);

        let x = dn.x - NODE_WIDTH / 2;
        let y = dn.y - NODE_HEIGHT / 2;
        let style = undefined;
        let width = NODE_WIDTH;
        let height = NODE_HEIGHT;

        if (isParent) {
            const b = parentBounds[node.id];
            if (b) {
                width = (b.maxX - b.minX) + GROUP_PADDING * 2;
                height = (b.maxY - b.minY) + GROUP_PADDING * 2;
                style = { ...GROUP_STYLE, width, height };
                x = b.minX - GROUP_PADDING;
                y = b.minY - GROUP_PADDING;
            }
        }

        // Adjust for relative coordinates in React Flow
        if (node.parentNode) {
            const pb = parentBounds[node.parentNode];
            if (pb) {
                x = (dn.x - NODE_WIDTH / 2) - (pb.minX - GROUP_PADDING);
                y = (dn.y - NODE_HEIGHT / 2) - (pb.minY - GROUP_PADDING);
            }
        }

        return { ...node, position: { x, y }, style, width, height };
    });
};


/**
 * Apply manual positions from DSL, falling back to auto-layout for unpositioned nodes
 */
export const applyManualPositions = (nodes, positions) => {
    // 1. Assign positions to children (relative to parent if they have one)
    let processedNodes = nodes.map(node => {
        if (positions.nodes?.[node.data.name]) {
            const nodeData = positions.nodes[node.data.name];
            return {
                ...node,
                position: { x: nodeData.x, y: nodeData.y },
                data: {
                    ...node.data,
                    style: nodeData.style || {}
                }
            };
        }
        return { ...node };
    });

    // 2. Iteratively adjust parents from bottom up
    // We do this multiple times because resizing a parent might affect ITS parent
    let changed = true;
    let iterations = 0;
    while (changed && iterations < 10) {
        changed = false;
        iterations++;

        const bounds = calculateGroupBounds(processedNodes);

        processedNodes = processedNodes.map(node => {
            const b = bounds[node.id];
            if (b) {
                const newWidth = Math.max(b.width, NODE_WIDTH + GROUP_PADDING * 2);
                const newHeight = Math.max(b.height, NODE_HEIGHT + GROUP_PADDING * 2);

                const hasShift = Math.abs(b.shiftX) > 0.1 || Math.abs(b.shiftY) > 0.1;
                const hasSizeChange = Math.abs((node.width || 0) - newWidth) > 0.1 || Math.abs((node.height || 0) - newHeight) > 0.1;

                if (hasSizeChange || hasShift) {
                    changed = true;

                    // Update parent
                    const updatedNode = {
                        ...node,
                        width: newWidth,
                        height: newHeight,
                        style: { ...GROUP_STYLE, width: newWidth, height: newHeight },
                        position: {
                            x: node.position.x + b.shiftX,
                            y: node.position.y + b.shiftY
                        }
                    };

                    // Offset ALL children of this parent in the NEXT state
                    // We'll mark them for update in the next pass or do it here.
                    // To keep it simple and avoid complex state management, 
                    // we'll just return the updated parent and the loop will re-calculate bounds.
                    // Actually, if we update the parent position but NOT the children, the relative pos breaks.
                    // So we MUST update children too.
                    return updatedNode;
                }
            }

            // Handle child offset if parent was shifted
            if (node.parentNode) {
                const pb = bounds[node.parentNode];
                if (pb && (Math.abs(pb.shiftX) > 0.1 || Math.abs(pb.shiftY) > 0.1)) {
                    // This is handled by the iterative nature and shift in relative space.
                    // Wait, if parent shifts X by 10, child (relative) must shift X by -10 to stay at same absolute.
                    return {
                        ...node,
                        position: {
                            x: node.position.x - pb.shiftX,
                            y: node.position.y - pb.shiftY
                        }
                    };
                }
            }

            return node;
        });
    }

    return processedNodes;
};
