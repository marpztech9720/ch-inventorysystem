import React, { useState, useMemo, useEffect } from 'react';
import { useInventory } from '../../contexts/InventoryContext';
import { Sale, LogType, OrderStatus, PackageComponent } from '../../types';
import { Card, Input, Button } from '../ui/common';
import { PACKAGES } from '../../constants';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { MagnifyingGlassIcon } from '../ui/Icon';

// Helper to identify package based on components
const findPackageName = (orderItems: PackageComponent[]): string => {
    for (const pkg of PACKAGES) {
        if (pkg.components.length !== orderItems.length) continue;
        
        const pkgCompMap = new Map(pkg.components.map(c => [c.name, c.quantity]));
        const orderCompMap = new Map(orderItems.map(c => [c.name, c.quantity]));

        if (pkgCompMap.size !== orderCompMap.size) continue;

        let isMatch = true;
        for (const [name, quantity] of pkgCompMap) {
            if (orderCompMap.get(name) !== quantity) {
                isMatch = false;
                break;
            }
        }
        if (isMatch) return pkg.name;
    }
    return 'Custom Order';
};

const MOCK_PACKAGE_PRICES: Record<string, number> = {
    'Package 1': 15000,
    'Package 2': 16500,
    'Package 3': 22000,
    'Package 4': 23500,
};

const SalesTrackerPage: React.FC = () => {
    const { logs, orders, loading } = useInventory();
    const [allSales, setAllSales] = useState<Sale[]>([]);
    
    // Filtering state
    const today = new Date();
    const lastMonth = new Date(today);
    lastMonth.setMonth(today.getMonth() - 1);
    
    const [startDate, setStartDate] = useState(lastMonth.toISOString().split('T')[0]);
    const [endDate, setEndDate] = useState(today.toISOString().split('T')[0]);
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        const processedSales: Sale[] = [];

        // 1. Process direct sales from logs
        logs.forEach(log => {
            if (log.type === LogType.OUT && log.details.startsWith('Package sold:')) {
                const priceMatch = log.details.match(/for ₱([\d,.]+)/);
                const customerMatch = log.details.match(/to (.+?) for/);
                const packageMatch = log.details.match(/Package sold: (.+?) to/);
                
                if (priceMatch && customerMatch && packageMatch) {
                    processedSales.push({
                        id: `log-${log.id}`,
                        timestamp: new Date(log.timestamp),
                        customerName: customerMatch[1],
                        details: `Direct Sale: ${packageMatch[1]}`,
                        revenue: parseFloat(priceMatch[1].replace(/,/g, '')),
                        type: 'Direct Sale'
                    });
                }
            }
        });

        // 2. Process completed orders
        orders.forEach(order => {
            if (order.status === OrderStatus.RECEIVED) {
                const packageName = findPackageName(order.items);
                const price = MOCK_PACKAGE_PRICES[packageName] || 0; // Use mock price
                const receivedDate = order.statusHistory.find(h => h.status === OrderStatus.RECEIVED)?.timestamp || order.createdAt;

                processedSales.push({
                    id: `order-${order.id}`,
                    timestamp: new Date(receivedDate),
                    customerName: order.customerName,
                    details: `Order: ${order.orderNumber} (${packageName})`,
                    revenue: price,
                    type: 'Order Completion'
                });
            }
        });
        
        processedSales.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
        setAllSales(processedSales);
    }, [logs, orders]);
    
    const filteredSales = useMemo(() => {
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);

        return allSales.filter(sale => {
            const saleDate = new Date(sale.timestamp);
            const isInDateRange = saleDate >= start && saleDate <= end;
            const matchesSearch = searchTerm === '' ||
                sale.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                sale.details.toLowerCase().includes(searchTerm.toLowerCase());
            
            return isInDateRange && matchesSearch;
        });
    }, [allSales, startDate, endDate, searchTerm]);
    
    const kpis = useMemo(() => {
        const totalRevenue = filteredSales.reduce((sum, sale) => sum + sale.revenue, 0);
        const totalSales = filteredSales.length;
        const averageSaleValue = totalSales > 0 ? totalRevenue / totalSales : 0;
        return { totalRevenue, totalSales, averageSaleValue };
    }, [filteredSales]);

    const chartData = useMemo(() => {
        const dailyRevenue: Map<string, number> = new Map();
        filteredSales.forEach(sale => {
            const day = new Date(sale.timestamp).toISOString().split('T')[0];
            dailyRevenue.set(day, (dailyRevenue.get(day) || 0) + sale.revenue);
        });
        return Array.from(dailyRevenue.entries())
            .map(([date, revenue]) => ({ date, revenue }))
            .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    }, [filteredSales]);


    if (loading && allSales.length === 0) {
        return <div className="text-center text-cyan-300">Loading Sales Data...</div>;
    }

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold text-cyan-300 tracking-wider">Sales Tracker</h1>

            {/* Filters */}
            <Card>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                    <Input type="date" label="Start Date" value={startDate} onChange={e => setStartDate(e.target.value)} />
                    <Input type="date" label="End Date" value={endDate} onChange={e => setEndDate(e.target.value)} />
                    <Button onClick={() => { /* Filtering is live */ }} className="w-full">Apply Filter</Button>
                </div>
            </Card>

            {/* KPIs */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card>
                    <h3 className="text-lg text-gray-400">Total Revenue</h3>
                    <p className="text-4xl font-bold text-cyan-300">₱{kpis.totalRevenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                </Card>
                <Card>
                    <h3 className="text-lg text-gray-400">Total Sales</h3>
                    <p className="text-4xl font-bold text-cyan-300">{kpis.totalSales}</p>
                </Card>
                <Card>
                    <h3 className="text-lg text-gray-400">Average Sale Value</h3>
                    <p className="text-4xl font-bold text-cyan-300">₱{kpis.averageSaleValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                </Card>
            </div>
            
            {/* Revenue Chart */}
            <Card>
                 <h2 className="text-xl font-semibold text-cyan-400 mb-4">Revenue Over Time</h2>
                 <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#4A5568" />
                            <XAxis dataKey="date" stroke="#A0AEC0" tick={{ fontSize: 12 }} />
                            <YAxis stroke="#A0AEC0" tickFormatter={(value) => `₱${Number(value).toLocaleString()}`} />
                            <Tooltip
                                contentStyle={{ backgroundColor: '#1A202C', border: '1px solid #4A5568' }}
                                labelStyle={{ color: '#E2E8F0' }}
                                formatter={(value: number) => [`₱${value.toLocaleString()}`, 'Revenue']}
                            />
                            <Legend />
                            <Line type="monotone" dataKey="revenue" stroke="#00ffff" strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 8 }} />
                        </LineChart>
                    </ResponsiveContainer>
                 </div>
            </Card>

            {/* Sales List */}
            <Card>
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-semibold text-cyan-400">Detailed Sales Log</h2>
                    <div className="relative w-full max-w-sm">
                        <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                        <Input 
                            type="text"
                            placeholder="Search by customer or details..."
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            className="pl-10"
                        />
                    </div>
                </div>
                 <div className="overflow-x-auto max-h-[600px]">
                    <table className="min-w-full divide-y-2 divide-gray-700">
                        <thead className="bg-gray-800 sticky top-0">
                            <tr>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-cyan-300 uppercase tracking-wider">Date</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-cyan-300 uppercase tracking-wider">Customer</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-cyan-300 uppercase tracking-wider">Details</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-cyan-300 uppercase tracking-wider">Type</th>
                                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-cyan-300 uppercase tracking-wider">Revenue</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-700">
                            {filteredSales.map(sale => (
                                <tr key={sale.id} className="hover:bg-gray-700/50">
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{sale.timestamp.toLocaleString()}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-white">{sale.customerName}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{sale.details}</td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${sale.type === 'Direct Sale' ? 'bg-purple-900 text-purple-200' : 'bg-green-900 text-green-200'}`}>
                                            {sale.type}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-bold text-cyan-300">
                                        ₱{sale.revenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                 </div>
                 {filteredSales.length === 0 && (
                     <div className="text-center py-8 text-gray-500">No sales data matches the current filters.</div>
                 )}
            </Card>
        </div>
    );
};

export default SalesTrackerPage;