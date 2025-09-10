import React, { useState } from 'react';
import { Card, Button, Input, Select } from '../ui/common';
import { PACKAGES } from '../../constants';
import { useInventory } from '../../contexts/InventoryContext';

const PackageSoldForm: React.FC = () => {
    const { removeStock, loading } = useInventory();
    const [packageName, setPackageName] = useState('');
    const [customerName, setCustomerName] = useState('');
    const [salePrice, setSalePrice] = useState('');
    const [notes, setNotes] = useState('');
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setMessage(null);

        if (!packageName || !customerName || !salePrice) {
            setMessage({ type: 'error', text: 'Please fill all required fields.' });
            return;
        }

        const selectedPackage = PACKAGES.find(p => p.name === packageName);
        if (!selectedPackage) {
            setMessage({ type: 'error', text: 'Selected package is invalid.' });
            return;
        }

        const reason = `Package sold: ${selectedPackage.name} to ${customerName} for ₱${salePrice}. Notes: ${notes || 'N/A'}`;
        
        const result = await removeStock(selectedPackage.components, reason);
        
        setMessage({ type: result.success ? 'success' : 'error', text: result.message });
        
        if (result.success) {
            setPackageName('');
            setCustomerName('');
            setSalePrice('');
            setNotes('');
        }
    };

    return (
        <div>
            <h1 className="text-3xl font-bold text-cyan-300 tracking-wider mb-6">Log Package Sale</h1>
            <Card>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <Select 
                        label="Package Sold" 
                        value={packageName}
                        onChange={e => setPackageName(e.target.value)}
                        required
                    >
                        <option value="">-- Select Package --</option>
                        {PACKAGES.map(p => <option key={p.name} value={p.name}>{p.name}</option>)}
                    </Select>
                    <Input 
                        label="Customer Name" 
                        type="text" 
                        placeholder="Enter customer's name" 
                        value={customerName}
                        onChange={e => setCustomerName(e.target.value)}
                        required 
                    />
                    <Input 
                        label="Sale Price" 
                        type="number" 
                        placeholder="Enter sale price" 
                        value={salePrice}
                        onChange={e => setSalePrice(e.target.value)}
                        required 
                    />
                     <div>
                        <label htmlFor="notes" className="block text-sm font-medium text-cyan-300 mb-1">Sale Notes</label>
                        <textarea
                            id="notes"
                            rows={3}
                            className="w-full bg-gray-800 border-2 border-gray-600 rounded-md p-2 text-gray-100 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-all duration-300"
                            placeholder="Add any relevant notes about the sale..."
                            value={notes}
                            onChange={e => setNotes(e.target.value)}
                        ></textarea>
                    </div>
                    {message && (
                        <div className={`p-3 rounded-md text-center ${message.type === 'success' ? 'bg-green-500/30 text-green-300' : 'bg-red-500/30 text-red-300'}`}>
                            {message.text}
                        </div>
                    )}
                    <Button type="submit" className="w-full" disabled={loading}>
                        {loading ? 'Processing Sale...' : 'Log Sale'}
                    </Button>
                </form>
            </Card>
        </div>
    );
};

export default PackageSoldForm;