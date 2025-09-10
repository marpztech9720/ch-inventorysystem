import React, { useState } from 'react';
import { StockItem } from '../../types';
import { filterInventoryWithAI } from '../../services/ai';
import { Input, Button } from '../ui/common';
import { SparklesIcon } from '../ui/Icon';

interface AIQueryBarProps {
    inventory: StockItem[];
    onFilterApplied: (itemNames: string[] | null, query: string) => void;
    isFiltering: boolean;
}

const AIQueryBar: React.FC<AIQueryBarProps> = ({ inventory, onFilterApplied, isFiltering }) => {
    const [query, setQuery] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!query.trim()) {
            onFilterApplied(null, "");
            return;
        }

        setIsLoading(true);
        setError(null);
        
        const result = await filterInventoryWithAI(query, inventory);

        if (result.error) {
            setError(result.error);
            onFilterApplied(null, "");
        } else if (result.itemNames) {
            onFilterApplied(result.itemNames, query);
        }
        
        setIsLoading(false);
    };

    return (
        <div className="space-y-2">
            <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row items-start gap-2">
                <Input
                    id="ai-query-input"
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Ask AI about your inventory... (e.g., 'show low stock items')"
                    className="flex-grow w-full"
                    disabled={isLoading || isFiltering}
                    aria-label="AI Inventory Query"
                />
                <Button 
                    type="submit" 
                    disabled={isLoading || isFiltering} 
                    className="w-full sm:w-auto"
                >
                    <SparklesIcon className="h-5 w-5 mr-2" />
                    {isLoading ? 'Thinking...' : 'Ask AI'}
                </Button>
            </form>
            {error && <p className="text-red-400 text-sm">{error}</p>}
        </div>
    );
};

export default AIQueryBar;