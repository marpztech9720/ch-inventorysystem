import React, { useState, useEffect, useRef } from 'react';
import { Button, Input, Select, Card } from '../ui/common';
import { useInventory } from '../../contexts/InventoryContext';
import { ITEM_IMAGES } from '../../constants';
import { generateSerialNumber, generateBarcode } from '../../services/utils';
import { QrCodeIcon, PencilIcon, TrashIcon } from '../ui/Icon';
import QRCodeScanner from '../scanner/QRCodeScanner';
import ManageItemsModal from './ManageItemsModal';

interface FormState {
    category: 'ItemList' | 'Accessories' | 'Others' | '';
    itemName: string;
    quantity: string;
    dafoxName: string;
    generatedSerial: string;
    generatedBarcode: string;
    itemImage: string;
}

const initialFormState: FormState = {
    category: '',
    itemName: '',
    quantity: '1',
    dafoxName: '',
    generatedSerial: '',
    generatedBarcode: '',
    itemImage: '',
};

const StockInForm: React.FC = () => {
    const { inventory, addStock, loading, itemList, accessoriesList, othersList } = useInventory();
    const [formState, setFormState] = useState<FormState>(initialFormState);
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
    const [isScannerOpen, setIsScannerOpen] = useState(false);
    const [isManageItemsModalOpen, setIsManageItemsModalOpen] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const lists = {
        ItemList: itemList,
        Accessories: accessoriesList,
        Others: othersList,
    };

    useEffect(() => {
        if (formState.itemName) {
            const commonState = {
                generatedBarcode: generateBarcode(),
                itemImage: formState.itemImage || ITEM_IMAGES[formState.itemName] || ITEM_IMAGES.default
            };
            if (formState.itemName !== 'Dafoxtech Eloading Board') {
                setFormState(prev => ({
                    ...prev,
                    generatedSerial: generateSerialNumber(),
                    ...commonState
                }));
            } else {
                 setFormState(prev => ({
                    ...prev,
                    generatedSerial: 'N/A - Use Dafox Name',
                    ...commonState
                }));
            }
        } else {
             setFormState(prev => ({ ...prev, generatedSerial: '', generatedBarcode: '', itemImage: '' }));
        }
    }, [formState.itemName]);

    const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setFormState({
            ...initialFormState,
            category: e.target.value as FormState['category'],
        });
    };

    const handleItemChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const selectedValue = e.target.value;
        if (selectedValue === '__MANAGE_LIST__') {
            setIsManageItemsModalOpen(true);
        } else {
            const newItemName = selectedValue;
            setFormState(prev => ({ 
                ...prev, 
                itemName: newItemName,
                itemImage: ITEM_IMAGES[newItemName] || ITEM_IMAGES.default
            }));
        }
    };

    const handleReset = () => {
        setFormState(initialFormState);
        setMessage(null);
    };

    const handleScan = (barcode: string) => {
        setIsScannerOpen(false);
        const foundInstance = inventory.flatMap(i => i.instances).find(inst => inst.barcode === barcode);
        if (foundInstance) {
            const stockItem = inventory.find(i => i.name === foundInstance.name);
            if(stockItem) {
                setFormState(prev => ({
                    ...prev,
                    category: stockItem.category,
                    itemName: stockItem.name,
                    quantity: '1',
                }));
                 setMessage({ type: 'success', text: `Found item: ${stockItem.name}.` });
                 setTimeout(() => setMessage(null), 3000);
            }
        } else {
            setMessage({ type: 'error', text: 'Barcode not found. Cannot determine item type.' });
        }
    };
    
    const triggerFileUpload = () => fileInputRef.current?.click();

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setFormState(prev => ({ ...prev, itemImage: reader.result as string }));
            };
            reader.readAsDataURL(file);
        }
    };

    const handleRemoveImage = () => {
        setFormState(prev => ({
            ...prev,
            itemImage: ITEM_IMAGES[prev.itemName] || ITEM_IMAGES.default
        }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const qty = parseInt(formState.quantity, 10);
        if (!formState.itemName || !formState.category || isNaN(qty) || qty <= 0) {
            setMessage({ type: 'error', text: 'Please fill all fields with valid values.' });
            return;
        }

        const itemToAdd = {
            name: formState.itemName,
            category: formState.category,
            quantity: qty,
            dafoxName: formState.itemName === 'Dafoxtech Eloading Board' ? formState.dafoxName : undefined,
            image: formState.itemImage
        };

        const result = await addStock([itemToAdd]);
        setMessage({ type: result.success ? 'success' : 'error', text: result.message });
        
        if (result.success) {
            handleReset();
        }
    };

    const isCustomImage = formState.itemImage?.startsWith('data:image/');


    return (
        <div>
            {isScannerOpen && <QRCodeScanner onScan={handleScan} onClose={() => setIsScannerOpen(false)} />}

            {formState.category && (
                 <ManageItemsModal
                    isOpen={isManageItemsModalOpen}
                    onClose={() => setIsManageItemsModalOpen(false)}
                    category={formState.category}
                />
            )}

            <div className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-bold text-cyan-300 tracking-wider">Stock-In Form</h1>
                 <Button onClick={() => setIsScannerOpen(true)} variant="secondary">
                    <QrCodeIcon className="w-5 h-5 mr-2" />
                    Scan to Pre-fill
                </Button>
            </div>
            <Card>
                <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Column 1: Form Inputs */}
                    <div className="space-y-4">
                        <Select label="Item Category" value={formState.category} onChange={handleCategoryChange} required>
                            <option value="">-- Select Category --</option>
                            <option value="ItemList">Item List</option>
                            <option value="Accessories">Accessories</option>
                            <option value="Others">Others</option>
                        </Select>

                        {formState.category && (
                             <div className="flex items-end gap-2">
                                <div className="flex-grow">
                                     <Select label="Item Name" value={formState.itemName} onChange={handleItemChange} required disabled={!formState.category}>
                                        <option value="">-- Select Item --</option>
                                        {lists[formState.category].map(item => <option key={item} value={item}>{item}</option>)}
                                        <option value="__MANAGE_LIST__" className="text-cyan-400 font-bold bg-gray-700">...Manage List...</option>
                                    </Select>
                                </div>
                                <Button
                                    type="button"
                                    variant="secondary"
                                    className="h-[44px] px-3"
                                    onClick={() => setIsManageItemsModalOpen(true)}
                                    title="Manage Item List"
                                >
                                    Manage
                                </Button>
                             </div>
                        )}
                        
                        {formState.itemName === 'Dafoxtech Eloading Board' && (
                             <Input label="Dafox Name" value={formState.dafoxName} onChange={e => setFormState(p=>({...p, dafoxName: e.target.value}))} required placeholder="Enter Dafox Name"/>
                        )}

                        <Input label="Quantity (Pieces)" type="number" min="1" value={formState.quantity} onChange={e => setFormState(p => ({ ...p, quantity: e.target.value }))} required />
                    </div>

                    {/* Column 2: Generated Info & Image Uploader */}
                    <div className="space-y-4">
                        {formState.itemName && (
                            <div className="flex flex-col items-center">
                                <label className="block text-sm font-medium text-cyan-300 mb-2">Item Image</label>
                                <div className="relative w-32 h-32 group">
                                    <img 
                                        src={formState.itemImage} 
                                        alt={formState.itemName || 'Item'} 
                                        className="w-full h-full object-cover rounded-lg border-2 border-cyan-500" 
                                    />
                                    <div className="absolute inset-0 bg-black/60 flex items-center justify-center gap-4 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg">
                                        <button 
                                            type="button" 
                                            onClick={triggerFileUpload} 
                                            className="p-2 rounded-full bg-gray-700/80 text-white hover:bg-cyan-500"
                                            title="Upload new image"
                                        >
                                            <PencilIcon className="w-5 h-5"/> 
                                        </button>
                                        {isCustomImage && (
                                            <button 
                                                type="button" 
                                                onClick={handleRemoveImage} 
                                                className="p-2 rounded-full bg-gray-700/80 text-white hover:bg-red-500"
                                                title="Remove custom image"
                                            >
                                                <TrashIcon className="w-5 h-5"/>
                                            </button>
                                        )}
                                    </div>
                                    <input 
                                        type="file" 
                                        ref={fileInputRef} 
                                        onChange={handleFileChange} 
                                        className="hidden" 
                                        accept="image/png, image/jpeg, image/webp"
                                    />
                                </div>
                            </div>
                        )}
                        <Input label="Generated Serial (for first item)" value={formState.generatedSerial} readOnly disabled />
                        <Input label="Generated Barcode (for first item)" value={formState.generatedBarcode} readOnly disabled />
                    </div>
                    
                    {/* Full-width submit button and message */}
                    <div className="md:col-span-2 space-y-4">
                        {message && (
                            <div className={`p-3 rounded-md text-center ${message.type === 'success' ? 'bg-green-500/30 text-green-300' : 'bg-red-500/30 text-red-300'}`}>
                                {message.text}
                            </div>
                        )}
                        <div className="flex flex-col sm:flex-row gap-4">
                            <Button type="button" variant="secondary" onClick={handleReset} className="w-full sm:w-auto">Reset Form</Button>
                            <Button type="submit" disabled={loading || !formState.itemName} className="w-full flex-grow">
                                {loading ? 'Processing...' : 'Add to Inventory'}
                            </Button>
                        </div>
                    </div>

                </form>
            </Card>
        </div>
    );
};

export default StockInForm;