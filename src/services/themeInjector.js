/**
 * Injects dark or light theme styles into Structurizr DSL
 */

const DARK_THEME_STYLES = `
    styles {
        element "Element" {
            color #ffffff
            background #1e293b
        }
        element "Software System" {
            background #1168bd
            color #ffffff
        }
        element "Container" {
            background #438dd5
            color #ffffff
        }
        element "Component" {
            background #85bbf0
            color #000000
        }
        element "Person" {
            background #08427b
            color #ffffff
            shape Person
        }
        element "Database" {
            shape Cylinder
        }
        element "Existing System" {
            background #64748b
            color #ffffff
        }
        relationship "Relationship" {
            color #94a3b8
        }
    }`;

const LIGHT_THEME_STYLES = `
    styles {
        element "Element" {
            color #000000
            background #f8fafc
        }
        element "Software System" {
            background #1168bd
            color #ffffff
        }
        element "Container" {
            background #438dd5
            color #ffffff
        }
        element "Component" {
            background #85bbf0
            color #000000
        }
        element "Person" {
            background #08427b
            color #ffffff
            shape Person
        }
        element "Database" {
            shape Cylinder
        }
        element "Existing System" {
            background #94a3b8
            color #ffffff
        }
        relationship "Relationship" {
            color #475569
        }
    }`;

/**
 * Injects theme-specific styles into the DSL
 * @param {string} dsl - The original DSL
 * @param {string} theme - 'dark' or 'light'
 * @returns {string} - DSL with theme styles injected
 */
/**
 * Robustly finds the matching closing brace for an opening brace at a given index.
 * @param {string} text The text to search in
 * @param {number} openIndex The index of the opening '{'
 * @returns {number|null} The index of the matching '}', or null if not found
 */
const findClosingBrace = (text, openIndex) => {
    let depth = 0;
    for (let i = openIndex; i < text.length; i++) {
        if (text[i] === '{') depth++;
        else if (text[i] === '}') {
            depth--;
            if (depth === 0) return i;
        }
    }
    return null;
};

export const injectThemeStyles = (dsl, theme) => {
    if (!dsl) return dsl;

    // Replace non-breaking spaces (sometimes injected by editors or clipboard) with regular spaces
    let processedDsl = dsl.replace(/\u00A0/g, ' ');

    const themeStyles = theme === 'dark' ? DARK_THEME_STYLES : LIGHT_THEME_STYLES;

    // 1. Check if there's already a styles block and replace it
    const stylesMatch = processedDsl.match(/styles\s*\{/);
    if (stylesMatch) {
        const startIndex = stylesMatch.index;
        const openBraceIndex = processedDsl.indexOf('{', startIndex);
        const closingBraceIndex = findClosingBrace(processedDsl, openBraceIndex);

        if (closingBraceIndex !== null) {
            return processedDsl.substring(0, startIndex) +
                themeStyles.trim() +
                processedDsl.substring(closingBraceIndex + 1);
        }
    }

    // 2. If no styles block, find the views block and inject styles before its closing brace
    const viewsMatch = processedDsl.match(/views\s*\{/);
    if (viewsMatch) {
        const startIndex = viewsMatch.index;
        const openBraceIndex = processedDsl.indexOf('{', startIndex);
        const closingBraceIndex = findClosingBrace(processedDsl, openBraceIndex);

        if (closingBraceIndex !== null) {
            return processedDsl.substring(0, closingBraceIndex) +
                '\n' + themeStyles + '\n' +
                processedDsl.substring(closingBraceIndex);
        }
    }

    // 3. If no views block, find the workspace block and wrap styles in a new views block
    // Flexible match for workspace { or workspace "name" "desc" {
    const workspaceMatch = processedDsl.match(/workspace\s*(?:"[^"]*?"\s*(?:"[^"]*?"\s*)?)?\{/);
    if (workspaceMatch) {
        const startIndex = workspaceMatch.index;
        const openBraceIndex = processedDsl.indexOf('{', startIndex);
        const closingBraceIndex = findClosingBrace(processedDsl, openBraceIndex);

        if (closingBraceIndex !== null) {
            return processedDsl.substring(0, closingBraceIndex) +
                '\n\n    views {\n' + themeStyles.trim() + '\n    }\n' +
                processedDsl.substring(closingBraceIndex);
        }
    }

    // 4. Final fallback if structure is unknown
    return processedDsl + '\n\nviews {\n' + themeStyles.trim() + '\n}';
};
