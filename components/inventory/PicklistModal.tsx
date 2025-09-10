import React, { useState, useRef } from 'react';
import { useInventory } from '../../contexts/InventoryContext';
import { Modal, Button, Input } from '../ui/common';
import { SparklesIcon, PrinterIcon, ExclamationTriangleIcon } from '../ui/Icon';
import { generatePicklistWithAI, PicklistResult } from '../../services/ai';

interface PicklistModalProps {
    isOpen: boolean;
    onClose: () => void;
}

const PicklistModal: React.FC<PicklistModalProps> = ({ isOpen, onClose }) => {
    const { inventory } = useInventory();
    const [query, setQuery] = useState('');
    const [result, setResult] = useState<PicklistResult | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const printRef = useRef<HTMLDivElement>(null);

    const handleGenerate = async (e?: React.FormEvent) => {
        e?.preventDefault();
        if (!query.trim()) return;

        setIsLoading(true);
        setError(null);
        setResult(null);

        const response = await generatePicklistWithAI(query, inventory);

        if (response.result) {
            setResult(response.result);
        } else if (response.error) {
            setError(response.error);
        }

        setIsLoading(false);
    };

    const handlePrint = () => {
        const printContent = printRef.current;
        if (printContent) {
            const printWindow = window.open('', '_blank', 'height=600,width=800');
            if (printWindow) {
                printWindow.document.write('<html><head><title>Picklist</title>');
                printWindow.document.write(`
                    <style>
                        body { font-family: sans-serif; margin: 20px; color: #333; }
                        h1, h2, h3 { color: #000; }
                        table { width: 100%; border-collapse: collapse; margin-top: 15px; }
                        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                        th { background-color: #f2f2f2; }
                        .shortages { color: #D32F2F; font-weight: bold; }
                        .shortages-table { border: 2px solid #D32F2F; margin-bottom: 20px; }
                        .shortages-table th { background-color: #FFCDD2; }
                    </style>
                `);
                printWindow.document.write('</head><body>');
                printWindow.document.write(printContent.innerHTML);
                printWindow.document.write('</body></html>');
                printWindow.document.close();
                printWindow.print();
            }
        }
    };

    const handleClose = () => {
        onClose();
        // Reset state after a short delay to allow for modal close animation
        setTimeout(() => {
            setQuery('');
            setResult(null);
            setError(null);
            setIsLoading(false);
        }, 300);
    };

    return (
        <Modal isOpen={isOpen} onClose={handleClose} title="AI Picklist Generator">
            <div className="space-y-4">
                <p className="text-sm text-gray-400">
                    Enter what you need to build. For example: <em className="text-cyan-300">"I need to build 2 package 1s and 1 package 4"</em>.
                </p>

                <form onSubmit={handleGenerate} className="flex gap-2">
                    <Input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Enter your build request..."
                        disabled={isLoading}
                        className="flex-grow"
                    />
                    <Button type="submit" disabled={isLoading || !query.trim()}>
                        <SparklesIcon className="h-5 w-5 mr-2" />
                        {isLoading ? 'Generating...' : 'Generate'}
                    </Button>
                </form>

                {error && <div className="p-3 text-center text-red-300 bg-red-500/20 rounded-md">{error}</div>}

                {isLoading && (
                     <div className="text-center py-8">
                        <div className="animate-pulse text-cyan-300">Analyzing inventory and generating picklist...</div>
                    </div>
                )}

                {result && (
                    <div className="animate-fadeIn" ref={printRef}>
                        <h2 className="text-xl font-bold text-cyan-300 mt-6 mb-2">Picklist Result</h2>
                        <p className="text-gray-300 mb-4">{result.summary}</p>
                        
                        {result.shortages.length > 0 && (
                            <div className="mb-6 p-4 rounded-lg bg-red-900/50 border border-red-500 shortages-table">
                                <h3 className="flex items-center gap-2 text-lg font-bold text-red-300 mb-2">
                                    <ExclamationTriangleIcon className="w-6 h-6" />
                                    Inventory Shortages
                                </h3>
                                <table className="min-w-full text-sm">
                                    <thead className="bg-red-800/50 text-red-200">
                                        <tr>
                                            <th className="py-2 px-3 text-left">Item</th>
                                            <th className="py-2 px-3 text-center">Required</th>
                                            <th className="py-2 px-3 text-center">Available</th>
                                            <th className="py-2 px-3 text-center shortages">Shortage</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-red-900/30">
                                        {result.shortages.map(item => (
                                            <tr key={item.name} className="border-b border-red-700/50">
                                                <td className="py-2 px-3 font-medium">{item.name}</td>
                                                <td className="py-2 px-3 text-center">{item.required}</td>
                                                <td className="py-2 px-3 text-center">{item.available}</td>
                                                <td className="py-2 px-3 text-center font-bold text-red-300 shortages">{item.shortage}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        <div>
                            <h3 className="text-lg font-bold text-cyan-300 mb-2">Items to Pick</h3>
                             <div className="max-h-80 overflow-y-auto pr-2">
                                <table className="min-w-full text-sm">
                                    <thead className="bg-gray-700 text-gray-200">
                                        <tr>
                                            <th className="py-2 px-3 text-left">Item Name</th>
                                            <th className="py-2 px-3 text-center">Required</th>
                                            <th className="py-2 px-3 text-center">Available</th>
                                            <th className="py-2 px-3 text-center font-semibold text-cyan-200">To Pick</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-gray-800/60">
                                        {result.picklist.map(item => (
                                            <tr key={item.name} className="border-b border-gray-700/50">
                                                <td className="py-2 px-3 font-medium text-white">{item.name}</td>
                                                <td className="py-2 px-3 text-center text-gray-300">{item.required}</td>
                                                <td className="py-2 px-3 text-center text-gray-300">{item.available}</td>
                                                <td className="py-2 px-3 text-center text-xl font-bold text-cyan-300">{item.toPick}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}
                
                <div className="flex justify-end gap-4 pt-4 border-t border-gray-700">
                    <Button variant="secondary" onClick={handleClose}>Close</Button>
                    {result && (
                         <Button onClick={handlePrint}>
                            <PrinterIcon className="h-5 w-5 mr-2" />
                            Print List
                        </Button>
                    )}
                </div>
            </div>
        </Modal>
    );
};

export default PicklistModal;