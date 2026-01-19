export const slugify = (str) => {
    if (!str) return '';
    return str.toLowerCase().replace(/[^a-z0-9]/g, '_').replace(/_+/g, '_');
};

/**
 * Parser to extract model hierarchy and views, supporting nested blocks.
 */
export const parseDSLStructure = (dsl) => {
    const structure = {
        people: [],
        systems: [],
        containers: [],
        components: [],
        groups: [],
        views: [],
        relationships: []
    };

    if (!dsl) return structure;

    const lines = dsl.split('\n');
    const stack = []; // To track current parent element: { id, depth }
    let currentDepth = 0;

    lines.forEach((line, index) => {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('//')) return;

        // Generic element regex: [id = ] type "Name" ["Description"] ["Technology"]
        const getMatch = (type) => {
            const regex = new RegExp(`(?:(\\w+)\\s*=\\s*)?${type}\\s+"([^"]+)"(?:\\s+"([^"]*)")?(?:\\s+"([^"]*)")?`, 'i');
            return trimmed.match(regex);
        };

        const isBlockStart = trimmed.endsWith('{') || trimmed.includes('{');
        const isBlockEnd = trimmed === '}' || trimmed.includes('}');

        // Track depth
        if (isBlockStart && !isBlockEnd) {
            currentDepth++;
        }

        // Handle element extraction
        let elementFound = false;

        // Extract Boundaries (Enterprise, Group)
        const enterpriseMatch = getMatch('enterprise');
        const groupMatch = getMatch('group');

        if (enterpriseMatch || groupMatch) {
            const match = enterpriseMatch || groupMatch;
            const type = enterpriseMatch ? 'enterprise' : 'group';
            const name = match[2];
            const baseId = slugify(match[1] || name);
            const id = baseId + `_${type}`;
            const parent = stack[stack.length - 1];

            structure.groups.push({
                id,
                baseId,
                name,
                type,
                line: index + 1,
                parentId: parent?.id
            });

            if (isBlockStart) stack.push({ id, depth: currentDepth });
            elementFound = true;
        }

        // Extract People
        const personMatch = !elementFound && getMatch('person');
        if (personMatch) {
            const name = personMatch[2];
            const baseId = slugify(personMatch[1] || name);
            const id = baseId + '_person';
            const parent = stack[stack.length - 1];
            structure.people.push({
                id,
                baseId,
                name,
                description: personMatch[3],
                line: index + 1,
                parentId: parent?.id
            });
            elementFound = true;
        }

        // Extract Systems
        const systemMatch = !elementFound && getMatch('softwareSystem');
        if (systemMatch) {
            const name = systemMatch[2];
            const baseId = slugify(systemMatch[1] || name);
            const id = baseId + '_system';
            const parent = stack[stack.length - 1];
            structure.systems.push({
                id,
                baseId,
                name,
                description: systemMatch[3],
                line: index + 1,
                parentId: parent?.id
            });
            if (isBlockStart) stack.push({ id, depth: currentDepth });
            elementFound = true;
        }

        // Extract Containers
        const containerMatch = !elementFound && getMatch('container');
        if (containerMatch) {
            const name = containerMatch[2];
            const baseId = slugify(containerMatch[1] || name);
            const id = baseId + '_container';
            const parent = stack[stack.length - 1];
            structure.containers.push({
                id,
                baseId,
                name,
                technology: containerMatch[4] || containerMatch[3],
                description: containerMatch[4] ? containerMatch[3] : '',
                line: index + 1,
                parentId: parent?.id
            });
            if (isBlockStart) stack.push({ id, depth: currentDepth });
            elementFound = true;
        }

        // Extract Components
        const componentMatch = !elementFound && getMatch('component');
        if (componentMatch) {
            const name = componentMatch[2];
            const baseId = slugify(componentMatch[1] || name);
            const id = baseId + '_component';
            const parent = stack[stack.length - 1];
            structure.components.push({
                id,
                baseId,
                name,
                technology: componentMatch[4] || componentMatch[3],
                description: componentMatch[4] ? componentMatch[3] : '',
                line: index + 1,
                parentId: parent?.id
            });
            if (isBlockStart) stack.push({ id, depth: currentDepth });
            elementFound = true;
        }

        // Extract Relationships: source -> target ["description"]
        const relationshipMatch = !elementFound && trimmed.match(/(\w+)\s*->\s*(\w+)(?:\s+"([^"]*)")?/i);
        if (relationshipMatch) {
            structure.relationships.push({
                source: relationshipMatch[1], // Use original ID/name for matching, but renderer will slugify
                target: relationshipMatch[2],
                description: relationshipMatch[3] || '',
                line: index + 1
            });
            elementFound = true;
        }

        // Extract Views
        const viewMatch = !elementFound && trimmed.match(/(systemContext|container|component|deployment|dynamic)\s+(\w+)(?:\s+"([^"]+)")?/i);
        if (viewMatch) {
            const view = {
                type: viewMatch[1].toLowerCase(),
                target: viewMatch[2], // Original identifier
                key: viewMatch[3] || viewMatch[2],
                line: index + 1,
                includes: [],
                excludes: []
            };
            structure.views.push(view);
            if (isBlockStart) stack.push({ id: view.key, depth: currentDepth, type: 'view', ref: view });
            elementFound = true;
        }

        // Extract Include/Exclude/Steps (within view blocks)
        const includeMatch = !elementFound && trimmed.match(/include\s+(.+)/i);
        const excludeMatch = !elementFound && trimmed.match(/exclude\s+(.+)/i);
        const dynamicStepMatch = !elementFound && trimmed.match(/(\w+)\s*->\s*(\w+)(?:\s+"([^"]*)")?/i);

        if (includeMatch || excludeMatch || dynamicStepMatch) {
            const parent = stack[stack.length - 1];
            if (parent && parent.type === 'view') {
                if (includeMatch || excludeMatch) {
                    const target = (includeMatch ? includeMatch[1] : excludeMatch[1]).trim();
                    const items = target.split(/\s+/).map(s => s.trim());
                    if (includeMatch) parent.ref.includes.push(...items);
                    else parent.ref.excludes.push(...items);
                } else if (dynamicStepMatch && parent.ref.type === 'dynamic') {
                    if (!parent.ref.steps) parent.ref.steps = [];
                    parent.ref.steps.push({
                        source: dynamicStepMatch[1], // Original identifier
                        target: dynamicStepMatch[2],
                        description: dynamicStepMatch[3] || '',
                        line: index + 1
                    });
                }
            }
            elementFound = true;
        }

        // Handle block closing
        if (isBlockEnd) {
            // If the element we are closing is on the stack, pop it
            if (stack.length > 0 && stack[stack.length - 1].depth === currentDepth) {
                stack.pop();
            }
            currentDepth--;
        }
    });

    return structure;
};
