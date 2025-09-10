import React, { useState } from 'react';
import { useInventory } from '../../contexts/InventoryContext';
import { Button, Input, Modal } from '../ui/common';
import { TrashIcon, ExclamationTriangleIcon } from '../ui/Icon';

interface ManageItemsModalProps {
    isOpen: boolean;
    onClose: () => void;
    category: 'ItemList' | 'Accessories' | 'Others';
}

const ManageItemsModal: React.FC<ManageItemsModalProps> = ({ isOpen, onClose, category }) => {
    const { 
        // Dynamically select the correct item list from context based on the category prop
        [category === 'ItemList' ? 'itemList' : category === 'Accessories' ? 'accessoriesList' : 'othersList']: items,
        addItemToList,
        removeItemFromList,
        inventory
    } = useInventory();
    
    const [newItemName, setNewItemName] = useState('');
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

    const handleAddItem = async () => {
        setMessage(null);
        const result = await addItemToList(category, newItemName);
        setMessage({ type: result.success ? 'success' : 'error', text: result.message });
        if (result.success) {
            setNewItemName('');
        }
    };

    const handleRemoveItem = async (itemName: string) => {
        setMessage(null);
        const result = await removeItemFromList(category, itemName);
        setMessage({ type: result.success ? 'success' : 'error', text: result.message });
    };

    const sortedItems = [...items].sort((a, b) => a.localeCompare(b));

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`Manage ${category}`}>
            <div className="space-y-4">
                {/* Add Item Form */}
                <div>
                    <h3 className="text-lg font-semibold text-cyan-300 mb-2">Add New Item</h3>
                    <div className="flex gap-2">
                        <Input 
                            value={newItemName}
                            onChange={(e) => setNewItemName(e.target.value)}
                            placeholder="Enter new item name..."
                            className="flex-grow"
                        />
                        <Button onClick={handleAddItem}>Add</Button>
                    </div>
                </div>

                {message && (
                    <div className={`p-2 rounded-md text-center text-sm ${message.type === 'success' ? 'bg-green-500/30 text-green-300' : 'bg-red-500/30 text-red-300'}`}>
                        {message.text}
                    </div>
                )}

                {/* Item List */}
                <div className="border-t border-gray-700 pt-4">
                    <h3 className="text-lg font-semibold text-cyan-300 mb-2">Existing Items</h3>
                    <div className="max-h-60 overflow-y-auto pr-2 bg-gray-900/50 rounded-md p-2 border border-gray-700">
                        {sortedItems.length > 0 ? (
                            <ul className="space-y-2">
                                {sortedItems.map(item => {
                                    const stockItem = inventory.find(i => i.name === item);
                                    const hasStock = stockItem && stockItem.quantity > 0;
                                    return (
                                        <li key={item} className="flex items-center justify-between p-2 bg-gray-800 rounded-md group">
                                            <span className="text-gray-200">{item}</span>
                                            <button 
                                                onClick={() => handleRemoveItem(item)}
                                                className="text-gray-500 hover:text-red-400 disabled:text-gray-600 disabled:cursor-not-allowed transition-colors"
                                                disabled={hasStock}
                                                title={hasStock ? `Cannot delete, item has ${stockItem.quantity} in stock.` : 'Delete item'}
                                            >
                                                {hasStock && <ExclamationTriangleIcon className="w-4 h-4 inline-block mr-1 text-yellow-40ag-yellow-400" />}
                                                <TrashIcon className="w-5 h-5" />
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                        ) : (
                            <p className="text-center text-gray-500 py-4">No items in this category.</p>
                        )}
                    </div>
                </div>

                <div className="flex justify-end pt-4">
                    <Button variant="secondary" onClick={onClose}>Close</Button>
                </div>
            </div>
        </Modal>
    );
};

export default ManageItemsModal;