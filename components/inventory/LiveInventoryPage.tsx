import React, { useState, useMemo } from 'react';
import { useInventory } from '../../contexts/InventoryContext';
import { StockItem, Permission } from '../../types';
import { Card, Input, Button } from '../ui/common';
import { ExclamationTriangleIcon, ChevronDownIcon, MagnifyingGlassIcon, XCircleIcon, DocumentArrowDownIcon, QrCodeIcon, CubeIcon } from '../ui/Icon';
import { useAuth } from '../../contexts/AuthContext';
import AIQueryBar from './AIQueryBar';
import QRCodeScanner from '../scanner/QRCodeScanner';
import PicklistModal from './PicklistModal';

const ThresholdManager: React.FC<{ item: StockItem }> = ({ item }) => {
    const { updateLowStockThreshold } = useInventory();
    const [threshold, setThreshold] = useState(item.lowStockThreshold?.toString() ?? '5');
    const [message, setMessage] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setMessage('');
        const numericThreshold = parseInt(threshold, 10);
        if (!isNaN(numericThreshold) && numericThreshold >= 0) {
            const result = await updateLowStockThreshold(item.name, numericThreshold);
            setMessage(result.message);
        } else {
            setMessage('Invalid number.');
        }
        setIsLoading(false);
        setTimeout(() => setMessage(''), 3000);
    };

    return (
        <form onSubmit={handleUpdate} className="mt-4 p-4 bg-gray-700/50 rounded-lg">
            <h5 className="font-semibold text-cyan-300 mb-2">Low Stock Alert Threshold</h5>
            <div className="flex items-center gap-2">
                <Input 
                    type="number"
                    min="0"
                    label="Threshold"
                    aria-label={`Low stock threshold for ${item.name}`}
                    id={`threshold-${item.name}`}
                    value={threshold}
                    onChange={(e) => setThreshold(e.target.value)}
                    className="w-24 py-1"
                />
                <Button type="submit" variant="secondary" className="py-2 px-3 text-sm" disabled={isLoading}>
                    {isLoading ? '...' : 'Set'}
                </Button>
                {message && <p className="text-sm text-cyan-300 animate-pulse">{message}</p>}
            </div>
        </form>
    );
};

const LiveInventoryPage: React.FC = () => {
    const { inventory, loading, error } = useInventory();
    const { hasPermission } = useAuth();
    const [searchTerm, setSearchTerm] = useState('');
    const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
    const [aiFilteredItems, setAiFilteredItems] = useState<string[] | null>(null);
    const [aiQuery, setAiQuery] = useState('');
    const [isScannerOpen, setIsScannerOpen] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
    const [isPicklistModalOpen, setIsPicklistModalOpen] = useState(false);


    const toggleRowExpansion = (itemName: string) => {
        setExpandedRows(prev => {
            const newSet = new Set(prev);
            if (newSet.has(itemName)) {
                newSet.delete(itemName);
            } else {
                newSet.add(itemName);
            }
            return newSet;
        });
    };
    
    const handleAIFilter = (itemNames: string[] | null, query: string) => {
        setAiFilteredItems(itemNames);
        setAiQuery(query);
    };
    
    const clearAIFilter = () => {
        setAiFilteredItems(null);
        setAiQuery('');
    };
    
    const showTemporaryMessage = (text: string, type: 'success' | 'error') => {
        setMessage({ text, type });
        setTimeout(() => setMessage(null), 4000);
    };

    const handleScan = (barcode: string) => {
        setIsScannerOpen(false);
        const foundItem = inventory.find(item => 
            item.instances.some(inst => inst.barcode === barcode)
        );
        if (foundItem) {
            setSearchTerm(foundItem.name);
            setExpandedRows(prev => new Set(prev).add(foundItem.name));
            showTemporaryMessage(`Found: ${foundItem.name}`, 'success');
            setTimeout(() => {
                const element = document.getElementById(`item-row-${foundItem.name}`);
                element?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }, 100);
        } else {
            showTemporaryMessage('Barcode not found in inventory.', 'error');
        }
    };

    const filteredInventory = useMemo(() => {
        let items = inventory;
        if (aiFilteredItems) {
            const filterSet = new Set(aiFilteredItems);
            items = items.filter(item => filterSet.has(item.name));
        }
        if (searchTerm) {
            items = items.filter(item =>
                item.name.toLowerCase().includes(searchTerm.toLowerCase())
            );
        }
        return items;
    }, [inventory, searchTerm, aiFilteredItems]);

    const handleExportCSV = () => {
        if (filteredInventory.length === 0) {
            showTemporaryMessage("No data to export.", "error");
            return;
        }

        const headers = ['Item Name', 'Quantity', 'Category', 'Status', 'Low Stock Threshold'];
        
        const rows = filteredInventory.map(item => {
            const threshold = item.lowStockThreshold ?? 5;
            let status = 'In Stock';
            if (item.quantity === 0) {
            status = 'Out of Stock';
            } else if (item.quantity <= threshold / 2) {
            status = 'Critical';
            } else if (item.quantity <= threshold) {
            status = 'Low Stock';
            }
            // Escape commas in item name by wrapping in double quotes
            const name = item.name.includes(',') ? `"${item.name}"` : item.name;

            return [
                name,
                item.quantity,
                item.category,
                status,
                item.lowStockThreshold ?? 5
            ].join(',');
        });

        const csvContent = [headers.join(','), ...rows].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        const date = new Date().toISOString().slice(0, 10);
        link.setAttribute('download', `chrometech_inventory_${date}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };


    const getRowClass = (item: StockItem) => {
        const threshold = item.lowStockThreshold ?? 5;
        if (item.quantity === 0) {
            // Heavily de-emphasize out-of-stock items by reducing opacity
            return 'bg-gray-900 opacity-40';
        }
        if (item.quantity <= threshold / 2) {
            // Make critical items highly visible with a more saturated red background
            return 'bg-red-900/60 border-l-4 border-red-500 hover:bg-red-900/75';
        }
        if (item.quantity <= threshold) {
            // Use a rich amber for low stock warnings for better visibility
            return 'bg-amber-800/50 border-l-4 border-amber-500 hover:bg-amber-800/65';
        }
        return 'bg-gray-800/60 hover:bg-gray-700/80'; // Default for in-stock items
    };

    const ItemStatus: React.FC<{ item: StockItem }> = ({ item }) => {
        const threshold = item.lowStockThreshold ?? 5;

        if (item.quantity === 0) {
            return <span className="flex items-center justify-center gap-2 px-2 py-1 text-xs font-medium text-gray-300 bg-gray-700 rounded-full">Out of Stock</span>;
        }
        if (item.quantity <= threshold / 2) {
            return <span title={`Critically Low (<= ${Math.floor(threshold / 2)})`} className="flex items-center justify-center gap-2 px-2 py-1 text-xs font-medium text-red-200 bg-red-800 rounded-full"><ExclamationTriangleIcon className="h-4 w-4" /> Critical</span>;
        }
        if (item.quantity <= threshold) {
            return <span title={`Low Stock (<= ${threshold})`} className="flex items-center justify-center gap-2 px-2 py-1 text-xs font-medium text-yellow-200 bg-yellow-700 rounded-full"><ExclamationTriangleIcon className="h-4 w-4" /> Low Stock</span>;
        }
        return <span className="flex items-center justify-center gap-2 px-2 py-1 text-xs font-medium text-green-200 bg-green-800 rounded-full">In Stock</span>;
    };
    
    // FIX: Added missing return statement for the component's JSX, which caused it to implicitly return void.
    // This resolves the type error and renders the inventory page.
    return (
        <div>
            <PicklistModal isOpen={isPicklistModalOpen} onClose={() => setIsPicklistModalOpen(false)} />
            {isScannerOpen && <QRCodeScanner onScan={handleScan} onClose={() => setIsScannerOpen(false)} />}
            
            {message && (
                <div className={`p-3 rounded-md text-center mb-4 ${message.type === 'success' ? 'bg-green-500/30 text-green-300' : 'bg-red-500/30 text-red-300'}`}>
                    {message.text}
                </div>
            )}

            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4 gap-4">
                <h1 className="text-3xl font-bold text-cyan-300 tracking-wider">Live Inventory</h1>
                <div className="flex items-center gap-2">
                    {hasPermission(Permission.EXPORT_INVENTORY) && (
                        <Button onClick={handleExportCSV} variant="secondary">
                            <DocumentArrowDownIcon className="w-5 h-5 mr-2" />
                            Export CSV
                        </Button>
                    )}
                    <Button onClick={() => setIsPicklistModalOpen(true)} variant="secondary">
                        <CubeIcon className="w-5 h-5 mr-2"/>
                        AI Picklist
                    </Button>
                    <Button onClick={() => setIsScannerOpen(true)} variant="secondary">
                        <QrCodeIcon className="w-5 h-5 mr-2" />
                        Scan Item
                    </Button>
                </div>
            </div>
            
            <div className="space-y-4 mb-4">
                <AIQueryBar inventory={inventory} onFilterApplied={handleAIFilter} isFiltering={!!aiFilteredItems} />
                {aiFilteredItems && (
                    <div className="flex items-center gap-2 p-2 bg-gray-700/50 rounded-md">
                        <p className="text-sm text-cyan-300 flex-grow">
                            AI Filter Active: <span className="font-semibold text-white">"{aiQuery}"</span> ({filteredInventory.length} results)
                        </p>
                        <Button onClick={clearAIFilter} variant="secondary" className="px-2 py-1 text-xs">
                            <XCircleIcon className="w-4 h-4 mr-1" />
                            Clear
                        </Button>
                    </div>
                )}
                <div className="relative">
                    <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                    <Input
                        type="text"
                        placeholder="Search by item name..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10"
                    />
                </div>
            </div>

            <Card>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y-2 divide-gray-700">
                        <thead className="bg-gray-800">
                            <tr>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-cyan-300 uppercase tracking-wider"></th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-cyan-300 uppercase tracking-wider">Item Name</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-cyan-300 uppercase tracking-wider">Quantity</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-cyan-300 uppercase tracking-wider">Status</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-cyan-300 uppercase tracking-wider">Category</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-700">
                            {loading && (
                                <tr><td colSpan={5} className="text-center py-8 text-cyan-300">Loading inventory...</td></tr>
                            )}
                            {error && (
                                <tr><td colSpan={5} className="text-center py-8 text-red-400">{error}</td></tr>
                            )}
                            {!loading && !error && filteredInventory.length === 0 && (
                                <tr><td colSpan={5} className="text-center py-8 text-gray-500">No items match your search.</td></tr>
                            )}
                            {!loading && !error && filteredInventory.map(item => (
                                <React.Fragment key={item.name}>
                                    <tr id={`item-row-${item.name}`} className={`transition-colors ${getRowClass(item)}`}>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            {hasPermission(Permission.VIEW_INVENTORY_DETAILS) && (
                                                <button onClick={() => toggleRowExpansion(item.name)}>
                                                    <ChevronDownIcon className={`w-5 h-5 text-gray-400 transition-transform ${expandedRows.has(item.name) ? 'rotate-180' : ''}`} />
                                                </button>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center">
                                                <img className="h-10 w-10 rounded-md object-cover mr-4" src={item.image} alt={item.name} />
                                                <div className="text-sm font-medium text-white">{item.name}</div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-lg font-bold text-white">{item.quantity}</td>
                                        <td className="px-6 py-4 whitespace-nowrap"><ItemStatus item={item} /></td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-400">{item.category}</td>
                                    </tr>
                                    {hasPermission(Permission.VIEW_INVENTORY_DETAILS) && expandedRows.has(item.name) && (
                                        <tr className="bg-gray-900">
                                            <td colSpan={5} className="p-0">
                                                <div className="p-4">
                                                    <h4 className="font-bold text-cyan-300 mb-2">Item Instances ({item.instances.length})</h4>
                                                    <div className="max-h-60 overflow-y-auto bg-black/30 p-2 rounded-md">
                                                        <table className="min-w-full text-sm">
                                                            <thead>
                                                                <tr>
                                                                    <th className="py-1 px-2 text-left text-gray-400">Serial #</th>
                                                                    <th className="py-1 px-2 text-left text-gray-400">Barcode</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody>
                                                            {item.instances.map(instance => (
                                                                <tr key={instance.id} className="border-t border-gray-700">
                                                                    <td className="py-1 px-2 font-mono text-gray-300">{instance.serial}</td>
                                                                    <td className="py-1 px-2 font-mono text-gray-300">{instance.barcode}</td>
                                                                </tr>
                                                            ))}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                    {hasPermission(Permission.EDIT_STOCK_THRESHOLDS) && <ThresholdManager item={item} />}
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                </React.Fragment>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Card>
        </div>
    );
};

export default LiveInventoryPage;
