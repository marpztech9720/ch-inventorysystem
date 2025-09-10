import { StockItem } from "../types";
import { PACKAGES } from "../constants";

/**
 * NOTE: The AI service has been temporarily disabled due to a configuration issue
 * with the module loader. This function will return an error message until the
 * underlying platform issue is resolved.
 */
export const filterInventoryWithAI = async (
    query: string,
    inventory: StockItem[]
): Promise<{ itemNames?: string[]; error?: string }> => {
    return { error: "AI Service is temporarily unavailable due to a configuration issue." };
};

export interface PicklistItem {
    name: string;
    required: number;
    available: number;
    toPick: number;
}

export interface ShortageItem {
    name: string;
    required: number;
    available: number;
    shortage: number;
}

export interface PicklistResult {
    picklist: PicklistItem[];
    shortages: ShortageItem[];
    summary: string;
}


/**
 * NOTE: The external AI service is temporarily unavailable.
 * This function uses a local simulation to parse the query and generate a picklist.
 * It understands queries like "2 package 1s and 1 package 3".
 */
export const generatePicklistWithAI = async (
    query: string,
    inventory: StockItem[]
): Promise<{ result?: PicklistResult; error?: string }> => {
    
    await new Promise(res => setTimeout(res, 1500)); // Simulate network delay

    try {
        const requestedPackages: Map<string, number> = new Map();
        // Regex to find patterns like "2 package 1", "1 package 2", "package 3"
        const regex = /(\d*)\s*(package\s+\d+)/gi;
        let match;
        
        while ((match = regex.exec(query)) !== null) {
            const quantity = parseInt(match[1] || '1', 10);
            // Normalize package name: "package 1" -> "Package 1"
            const packageName = match[2].toLowerCase().replace(/\b\w/g, l => l.toUpperCase());
            
            const existingPkg = PACKAGES.find(p => p.name.toLowerCase() === packageName.toLowerCase());
            if (existingPkg) {
                requestedPackages.set(existingPkg.name, (requestedPackages.get(existingPkg.name) || 0) + quantity);
            }
        }
        
        if (requestedPackages.size === 0) {
            return { error: "I couldn't understand the request. Please ask for packages, like '1 package 1 and 2 package 3s'." };
        }
        
        const requiredComponents: Map<string, number> = new Map();
        requestedPackages.forEach((quantity, packageName) => {
            const pkg = PACKAGES.find(p => p.name === packageName)!;
            pkg.components.forEach(component => {
                const totalRequired = component.quantity * quantity;
                requiredComponents.set(component.name, (requiredComponents.get(component.name) || 0) + totalRequired);
            });
        });

        const picklist: PicklistItem[] = [];
        const shortages: ShortageItem[] = [];
        const inventoryMap = new Map(inventory.map(item => [item.name, item.quantity]));

        requiredComponents.forEach((required, name) => {
            const available = inventoryMap.get(name) || 0;
            const toPick = Math.min(required, available);

            picklist.push({ name, required, available, toPick });

            if (available < required) {
                shortages.push({
                    name,
                    required,
                    available,
                    shortage: required - available,
                });
            }
        });
        
        picklist.sort((a, b) => a.name.localeCompare(b.name));
        shortages.sort((a, b) => a.name.localeCompare(b.name));

        const summaryParts: string[] = [];
        requestedPackages.forEach((q, n) => summaryParts.push(`${q}x ${n}`));
        const summary = `Generated picklist for: ${summaryParts.join(', ')}.`;

        return { result: { picklist, shortages, summary } };

    } catch (e) {
        console.error("Picklist generation failed:", e);
        return { error: "An unexpected error occurred while generating the picklist." };
    }
};