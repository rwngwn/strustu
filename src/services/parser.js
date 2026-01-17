/**
 * Extremely basic regex-based parser to extract model hierarchy and views.
 */
export const parseDSLStructure = (dsl) => {
    const structure = {
        people: [],
        systems: [],
        containers: [],
        components: [],
        views: []
    };

    if (!dsl) return structure;

    const lines = dsl.split('\n');

    lines.forEach((line, index) => {
        const trimmed = line.trim();

        // Extract People: id = person "Name"
        const personMatch = trimmed.match(/(\w+)\s*=\s*person\s+"([^"]+)"/i) ||
            trimmed.match(/person\s+"([^"]+)"/i);
        if (personMatch) {
            structure.people.push({
                id: personMatch[1],
                name: personMatch[2] || personMatch[1],
                line: index + 1
            });
        }

        // Extract Systems: softwareSystem "Name"
        const systemMatch = trimmed.match(/(\w+)\s*=\s*softwareSystem\s+"([^"]+)"/i) ||
            trimmed.match(/softwareSystem\s+"([^"]+)"/i);
        if (systemMatch) {
            structure.systems.push({
                id: systemMatch[1],
                name: systemMatch[2] || systemMatch[1],
                line: index + 1
            });
        }

        // Extract Containers: container "Name"
        const containerMatch = trimmed.match(/(\w+)\s*=\s*container\s+"([^"]+)"/i) ||
            trimmed.match(/container\s+"([^"]+)"/i);
        if (containerMatch) {
            structure.containers.push({
                id: containerMatch[1],
                name: containerMatch[2],
                line: index + 1
            });
        }

        // Extract Components: component "Name"
        const componentMatch = trimmed.match(/(\w+)\s*=\s*component\s+"([^"]+)"/i) ||
            trimmed.match(/component\s+"([^"]+)"/i);
        if (componentMatch) {
            structure.components.push({
                id: componentMatch[1],
                name: componentMatch[2],
                line: index + 1
            });
        }

        // Extract Views: systemContext/container/component/dynamic "Name" "Key"
        // Also captures 'dynamic bankingSystem "SignIn" ...'
        const viewMatch = trimmed.match(/(systemContext|container|component|deployment|dynamic)\s+(\w+)\s+"([^"]+)"/i);
        if (viewMatch) {
            structure.views.push({
                type: viewMatch[1].toLowerCase(),
                target: viewMatch[2],
                key: viewMatch[3],
                line: index + 1
            });
        }
    });

    return structure;
};
