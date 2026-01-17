/**
 * Utility to manage element positions in Structurizr DSL via special comments.
 * Format: // #pos { "ElementId": { "x": 100, "y": 200 } }
 */

/**
 * Extracts positions from DSL comments
 * @param {string} dsl 
 * @returns {Object} { id: { x, y } }
 */
export const parsePositionsFromDSL = (dsl) => {
    const positions = {};
    if (!dsl) return positions;

    const regex = /\/\/\s*#pos\s*({.*})/g;
    let match;
    while ((match = regex.exec(dsl)) !== null) {
        try {
            const data = JSON.parse(match[1]);
            Object.assign(positions, data);
        } catch (e) {
            console.error('Failed to parse position comment:', e);
        }
    }
    return positions;
};

/**
 * Updates positions in DSL comments or adds new one
 * @param {string} dsl 
 * @param {Object} positions 
 * @returns {string} 
 */
export const updateDSLWithPositions = (dsl, positions) => {
    if (!dsl) return dsl;

    const posTag = `// #pos ${JSON.stringify(positions)}`;
    const regex = /\/\/\s*#pos\s*{.*}/;

    if (regex.test(dsl)) {
        return dsl.replace(regex, posTag);
    } else {
        // Find workspace block and inject at the top or after model/views
        return dsl.replace(/(workspace\s*".*?"\s*".*?"\s*\{)/, `$1\n    ${posTag}`);
    }
};

/**
 * Generates coordinate offsets for the SVG overlay
 * Kroki/Structurizr doesn't support manual layout in the DSL directly, 
 * so we use these coordinates to translate the rendered SVG elements.
 */
export const applyPositionMetadata = (positions) => {
    // This will be used in the UI to offset elements
    return positions;
};
