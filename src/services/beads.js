/**
 * Moves an element's definition to be inside a new parent block in the DSL.
 * This is used for "smart reparenting" when a node is dragged into a group.
 * @param {string} dsl - The current DSL text
 * @param {string} elementName - Name/ID of the element to move
 * @param {string} targetParentId - ID of the new parent (or null for root)
 * @param {object} structure - The parsed structure from parseDSLStructure
 * @returns {string} The updated DSL
 */
export const updateDSLWithReparenting = (dsl, elementName, targetParentId, structure) => {
    if (!dsl || !elementName) return dsl;

    const lines = dsl.split('\n');

    // 1. Find the element to move
    const allElements = [
        ...(structure.people || []),
        ...(structure.systems || []),
        ...(structure.containers || []),
        ...(structure.components || []),
        ...(structure.groups || [])
    ];

    const element = allElements.find(el => el.name === elementName || el.baseId === elementName || el.id === elementName);
    if (!element) return dsl;

    // If it's already in the target parent, do nothing
    if (element.parentId === targetParentId) return dsl;

    const sourceLineIdx = element.line - 1;
    const lineToMove = lines[sourceLineIdx];
    if (!lineToMove) return dsl;

    // 2. Remove the line from its current position
    lines.splice(sourceLineIdx, 1);

    // 3. Find where to insert
    let insertIdx = -1;
    if (!targetParentId) {
        // Find 'model {' or 'workspace {' block end if exists, or just root
        const modelIdx = lines.findIndex(l => l.trim().startsWith('model'));
        if (modelIdx !== -1) {
            // Find closing brace of model
            let depth = 0;
            for (let i = modelIdx; i < lines.length; i++) {
                if (lines[i].includes('{')) depth++;
                if (lines[i].includes('}')) {
                    depth--;
                    if (depth === 0) {
                        insertIdx = i; // Insert before closing brace of model
                        break;
                    }
                }
            }
        }
        if (insertIdx === -1) insertIdx = lines.length;
    } else {
        // Find target parent's block start
        const parent = allElements.find(el => el.id === targetParentId);
        if (parent) {
            // Adjust parent line because we might have removed a line above it
            let actualParentLineIdx = parent.line - 1;
            if (sourceLineIdx < actualParentLineIdx) {
                actualParentLineIdx--;
            }

            // Find the opening brace of the parent
            for (let i = actualParentLineIdx; i < lines.length; i++) {
                if (lines[i].includes('{')) {
                    insertIdx = i + 1; // Insert right after opening brace
                    break;
                }
            }
        }
    }

    if (insertIdx !== -1) {
        // Adjust indentation of the line to match target context
        const leadingWhitespace = insertIdx < lines.length ? (lines[insertIdx].match(/^\s*/) || ['    '])[0] : '    ';
        const cleanedLine = lineToMove.trim();
        lines.splice(insertIdx, 0, leadingWhitespace + cleanedLine);
    } else {
        lines.push(lineToMove);
    }

    return lines.join('\n');
};

// Deprecated: DSL position comments are no longer used.
export const parsePositionsFromDSL = () => ({});
export const updateDSLWithPositions = (dsl) => dsl;
