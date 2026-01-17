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
export const injectThemeStyles = (dsl, theme) => {
    if (!dsl) return dsl;

    const themeStyles = theme === 'dark' ? DARK_THEME_STYLES : LIGHT_THEME_STYLES;

    // Check if there's already a styles block
    const stylesRegex = /styles\s*\{[\s\S]*?\n\s*\}/;

    if (stylesRegex.test(dsl)) {
        // Replace existing styles block with themed styles
        return dsl.replace(stylesRegex, themeStyles.trim());
    } else {
        // Find the views block and inject styles before the closing brace
        const viewsRegex = /(views\s*\{[\s\S]*?)(\n\s*\})/;

        if (viewsRegex.test(dsl)) {
            return dsl.replace(viewsRegex, `$1\n${themeStyles}\n$2`);
        } else {
            // If no views block, just append at the end
            return dsl + '\n' + themeStyles;
        }
    }
};
