import React, { useState, useMemo } from 'react';
import { Button, Input, Select, Card } from '../ui/common';
import { useInventory } from '../../contexts/InventoryContext';
import { PACKAGES } from '../../constants';
import { PackageComponent, StockItem } from '../../types';
import { ExclamationTriangleIcon, InformationCircleIcon, QrCodeIcon, TrashIcon } from '../ui/Icon';
import QRCodeScanner from '../scanner/QRCodeScanner';

interface ItemToRemove {
  name: string;
  quantity: number;
}

const StockOutForm: React.FC = () => {
    const { inventory, removeStock, loading } = useInventory();
    
    const [mode, setMode] = useState<'package' | 'item'>('package');
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
    const [isScannerOpen, setIsScannerOpen] = useState(false);

    // State for Package mode
    const [selectedPackageName, setSelectedPackageName] = useState('');

    // State for Item mode
    const [itemsToStockOut, setItemsToStockOut] = useState<ItemToRemove[]>([]);
    const [reason, setReason] = useState('');
    const [manualItemName, setManualItemName] = useState('');
    const [manualQuantity, setManualQuantity] = useState('1');

    const getStockItem = (itemName: string): StockItem | undefined => {
        return inventory.find(i => i.name === itemName);
    };

    const showTemporaryMessage = (text: string, type: 'success' | 'error') => {
        setMessage({ text, type });
        setTimeout(() => setMessage(null), 3000);
    };

    const handleModeChange = (newMode: 'package' | 'item') => {
        if (mode !== newMode) {
            setMode(newMode);
            // Reset state when switching modes to avoid confusion
            setMessage(null);
            setSelectedPackageName('');
            setItemsToStockOut([]);
            setReason('');
        }
    };
    
    // --- ITEM MODE LOGIC ---

    const handleAddItemManually = () => {
        if (!manualItemName) {
            showTemporaryMessage('Please select an item to add.', 'error');
            return;
        }
        const qty = parseInt(manualQuantity, 10);
        if (isNaN(qty) || qty <= 0) {
            showTemporaryMessage('Please enter a valid quantity.', 'error');
            return;
        }

        const stockItem = getStockItem(manualItemName);
        if (!stockItem) return; // Should not happen

        const existingItem = itemsToStockOut.find(item => item.name === manualItemName);
        const currentRequestedQty = existingItem ? existingItem.quantity : 0;
        
        if (currentRequestedQty + qty > stockItem.quantity) {
            showTemporaryMessage(`Cannot add ${qty} of ${manualItemName}. Only ${stockItem.quantity - currentRequestedQty} more available.`, 'error');
            return;
        }

        if (existingItem) {
            setItemsToStockOut(items => items.map(item => item.name === manualItemName ? { ...item, quantity: item.quantity + qty } : item));
        } else {
            setItemsToStockOut(items => [...items, { name: manualItemName, quantity: qty }]);
        }

        showTemporaryMessage(`Added ${qty} x ${manualItemName}.`, 'success');
        setManualItemName('');
        setManualQuantity('1');
    };

    const handleScan = (barcode: string) => {
        setIsScannerOpen(false);
        const foundInstance = inventory.flatMap(i => i.instances).find(inst => inst.barcode === barcode);
        
        if (!foundInstance) {
            showTemporaryMessage('Scanned barcode was not found in inventory.', 'error');
            return;
        }

        const stockItem = getStockItem(foundInstance.name);
        if (!stockItem || stockItem.quantity <= 0) {
            showTemporaryMessage(`Scanned item (${foundInstance.name}) is out of stock.`, 'error');
            return;
        }

        const existingItem = itemsToStockOut.find(item => item.name === foundInstance.name);
        const currentRequestedQty = existingItem ? existingItem.quantity : 0;

        if (currentRequestedQty >= stockItem.quantity) {
            showTemporaryMessage(`No more stock available for ${foundInstance.name}.`, 'error');
            return;
        }

        if (existingItem) {
            setItemsToStockOut(items => items.map(item => item.name === foundInstance.name ? { ...item, quantity: item.quantity + 1 } : item));
            showTemporaryMessage(`Incremented ${foundInstance.name}.`, 'success');
        } else {
            setItemsToStockOut(items => [...items, { name: foundInstance.name, quantity: 1 }]);
            showTemporaryMessage(`Added ${foundInstance.name} to list.`, 'success');
        }
    };
    
    const handleUpdateQuantity = (itemName: string, newQuantity: string) => {
        const qty = parseInt(newQuantity, 10);
        if (isNaN(qty) || qty < 1) return;

        const stockItem = getStockItem(itemName);
        if (stockItem && qty > stockItem.quantity) {
            showTemporaryMessage(`Only ${stockItem.quantity} of ${itemName} available.`, 'error');
            return;
        }

        setItemsToStockOut(items => items.map(item => item.name === itemName ? { ...item, quantity: qty } : item));
    };

    const handleRemoveItem = (itemName: string) => {
        setItemsToStockOut(items => items.filter(item => item.name !== itemName));
    };
    
    // --- SUBMISSION ---

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setMessage(null);

        let itemsToRemove: PackageComponent[] = [];
        let stockOutReason = '';

        if (mode === 'package') {
            const pkg = PACKAGES.find(p => p.name === selectedPackageName);
            if (!pkg) {
                showTemporaryMessage('Please select a valid package.', 'error');
                return;
            }
            itemsToRemove = pkg.components;
            stockOutReason = `Package: ${pkg.name}`;
        } else if (mode === 'item') {
            if (itemsToStockOut.length === 0) {
                showTemporaryMessage('Please add at least one item to the list.', 'error');
                return;
            }
            if (!reason.trim()) {
                showTemporaryMessage('Please provide a reason for the stock-out.', 'error');
                return;
            }
            itemsToRemove = itemsToStockOut;
            stockOutReason = reason;
        }

        const result = await removeStock(itemsToRemove, stockOutReason);
        showTemporaryMessage(result.message, result.success ? 'success' : 'error');

        if (result.success) {
            setSelectedPackageName('');
            setItemsToStockOut([]);
            setReason('');
        }
    };
    
    // --- MEMOIZED DETAILS ---
    const packageDetails = useMemo(() => {
        if (mode !== 'package' || !selectedPackageName) return null;
        return PACKAGES.find(p => p.name === selectedPackageName)?.components;
    }, [mode, selectedPackageName]);

    const isPackageFulfillable = useMemo(() => {
        if (!packageDetails) return false;
        return packageDetails.every(comp => (getStockItem(comp.name)?.quantity ?? 0) >= comp.quantity);
    }, [packageDetails, inventory]);


    return (
        <div>
             {isScannerOpen && <QRCodeScanner onScan={handleScan} onClose={() => setIsScannerOpen(false)} />}
            <h1 className="text-3xl font-bold text-cyan-300 tracking-wider mb-6">Stock-Out Form</h1>
            
            <div className="flex border-b-2 border-cyan-500/30 mb-6">
                <button 
                    className={`px-4 py-2 text-lg font-semibold transition-colors ${mode === 'package' ? 'text-cyan-300 border-b-2 border-cyan-300' : 'text-gray-400 hover:text-white'}`}
                    onClick={() => handleModeChange('package')}
                >
                    By Package
                </button>
                 <button 
                    className={`px-4 py-2 text-lg font-semibold transition-colors ${mode === 'item' ? 'text-cyan-300 border-b-2 border-cyan-300' : 'text-gray-400 hover:text-white'}`}
                    onClick={() => handleModeChange('item')}
                >
                    By Item
                </button>
            </div>
            
            <form onSubmit={handleSubmit}>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2">
                        {/* PACKAGE MODE UI */}
                        {mode === 'package' && (
                             <Card className="animate-fadeIn">
                                 <h2 className="text-xl font-bold text-cyan-400 mb-4">Select a Package</h2>
                                <Select 
                                    label="Stock-Out by Package" 
                                    value={selectedPackageName} 
                                    onChange={(e) => setSelectedPackageName(e.target.value)}
                                >
                                    <option value="">-- Choose a Package --</option>
                                    {PACKAGES.map(p => <option key={p.name} value={p.name}>{p.name}</option>)}
                                </Select>
                            </Card>
                        )}
                        
                        {/* ITEM MODE UI */}
                        {mode === 'item' && (
                             <div className="space-y-6 animate-fadeIn">
                                <Card>
                                    <Input 
                                        label="Reason for Stock-Out"
                                        value={reason}
                                        onChange={(e) => setReason(e.target.value)}
                                        placeholder="e.g., Build for Order #123, Internal repair"
                                        required
                                    />
                                </Card>
                                <Card>
                                    <h2 className="text-xl font-bold text-cyan-400 mb-4">Add Items to List</h2>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                                        <div className="md:col-span-2">
                                            <Select 
                                                label="Item Name"
                                                value={manualItemName}
                                                onChange={(e) => setManualItemName(e.target.value)}
                                            >
                                                <option value="">-- Select an Item --</option>
                                                {inventory.filter(i => i.quantity > 0).map(i => (
                                                    <option key={i.name} value={i.name}>{i.name} (In Stock: {i.quantity})</option>
                                                ))}
                                            </Select>
                                        </div>
                                        <Input 
                                            label="Quantity" 
                                            type="number" 
                                            min="1" 
                                            value={manualQuantity}
                                            onChange={(e) => setManualQuantity(e.target.value)}
                                        />
                                    </div>
                                    <div className="flex flex-col sm:flex-row gap-4 mt-4">
                                        <Button type="button" onClick={handleAddItemManually} className="flex-grow">Add to List</Button>
                                        <Button type="button" onClick={() => setIsScannerOpen(true)} variant="secondary" className="flex-grow">
                                            <QrCodeIcon className="h-5 w-5 mr-2"/>
                                            Scan to Add
                                        </Button>
                                    </div>
                                </Card>
                            </div>
                        )}
                    </div>

                    <Card className="lg:col-span-1">
                        <h2 className="text-xl font-semibold text-cyan-400 mb-4">Details & Confirmation</h2>
                        
                        {/* Package Details Panel */}
                        {mode === 'package' && packageDetails && (
                            <div className="animate-fadeIn">
                                <div className={`flex items-center gap-2 p-3 rounded-md mb-4 text-sm font-bold ${isPackageFulfillable ? 'bg-green-500/30 text-green-200' : 'bg-red-500/30 text-red-200'}`}>
                                    {isPackageFulfillable 
                                        ? <InformationCircleIcon className="h-5 w-5 flex-shrink-0" />
                                        : <ExclamationTriangleIcon className="h-5 w-5 flex-shrink-0" />
                                    }
                                    <span>{isPackageFulfillable ? 'All items in stock' : 'Insufficient stock for this package'}</span>
                                </div>
                                
                                <ul className="space-y-2 text-sm max-h-96 overflow-y-auto pr-1">
                                    {packageDetails.map(comp => {
                                        const stockItem = getStockItem(comp.name);
                                        const availableQty = stockItem?.quantity ?? 0;
                                        const hasEnough = availableQty >= comp.quantity;
                                        return (
                                            <li key={comp.name} className={`flex items-center justify-between p-2 rounded-md ${hasEnough ? 'bg-gray-700/70' : 'bg-red-800/50'}`}>
                                                <span className="text-white font-medium">{comp.name} (x{comp.quantity})</span>
                                                <span className={`font-bold ${hasEnough ? 'text-white' : 'text-red-300'}`}>Stock: {availableQty}</span>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        )}
                        
                        {/* Item List Panel */}
                        {mode === 'item' && (
                             <div className="animate-fadeIn">
                                {itemsToStockOut.length > 0 ? (
                                     <ul className="space-y-2 text-sm max-h-96 overflow-y-auto pr-1">
                                        {itemsToStockOut.map(item => {
                                            const stockItem = getStockItem(item.name);
                                            return (
                                                <li key={item.name} className="flex items-center justify-between p-2 rounded-md bg-gray-700/70">
                                                    <div className="flex-grow">
                                                        <p className="text-white font-medium">{item.name}</p>
                                                        <p className="text-xs text-gray-400">Available: {stockItem?.quantity}</p>
                                                    </div>
                                                    <Input type="number" min="1" max={stockItem?.quantity} value={item.quantity} onChange={(e) => handleUpdateQuantity(item.name, e.target.value)} className="w-20 mx-2 py-1 text-center" />
                                                    <Button variant="danger" onClick={() => handleRemoveItem(item.name)} className="px-2 py-1 flex-shrink-0">
                                                        <TrashIcon className="w-4 h-4" />
                                                    </Button>
                                                </li>
                                            )
                                        })}
                                    </ul>
                                ) : (
                                    <div className="text-center text-gray-500 py-8">Add items to the stock-out list.</div>
                                )}
                            </div>
                        )}

                        {(!packageDetails && mode === 'package') && (
                            <div className="text-center text-gray-500 py-8">Select a package to see details.</div>
                        )}
                    </Card>

                    <div className="lg:col-span-3 mt-4 space-y-4">
                        {message && (
                            <div className={`p-3 rounded-md text-center ${message.type === 'success' ? 'bg-green-500/30 text-green-300' : 'bg-red-500/30 text-red-300'}`}>
                                {message.text}
                            </div>
                        )}
                        <Button 
                            type="submit" 
                            disabled={loading || (mode === 'package' && (!selectedPackageName || !isPackageFulfillable)) || (mode === 'item' && itemsToStockOut.length === 0)} 
                            className="w-full text-lg py-3"
                        >
                            {loading ? 'Processing...' : 'Confirm Stock-Out'}
                        </Button>
                    </div>

                </div>
            </form>
        </div>
    );
};

export default StockOutForm;