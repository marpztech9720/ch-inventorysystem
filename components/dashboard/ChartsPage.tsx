import React, { useMemo } from 'react';
import { BarChart, Bar, PieChart, Pie, Cell, Legend, Tooltip, ResponsiveContainer, XAxis, YAxis, CartesianGrid } from 'recharts';
import { useInventory } from '../../contexts/InventoryContext';
import { LogType, LogEntry, StockItem } from '../../types';
import { PACKAGES } from '../../constants';
import { Card } from '../ui/common';

// --- Data Processing Logic ---
const processLogData = (logs: LogEntry[]) => {
    const itemSales: { [key: string]: number } = {};
    const packageSales: { [key: string]: number } = {};

    logs.filter(log => log.type === LogType.OUT).forEach(log => {
        const pkgMatch = PACKAGES.find(p => log.details.includes(p.name));
        if (pkgMatch) {
            packageSales[pkgMatch.name] = (packageSales[pkgMatch.name] || 0) + 1;
        } else {
            log.items.forEach(item => {
                itemSales[item.name] = (itemSales[item.name] || 0) + item.quantity;
            });
        }
    });

    const formatForChart = (data: { [key: string]: number }) => Object.entries(data)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);

    return { itemChartData: formatForChart(itemSales), packageChartData: formatForChart(packageSales) };
};

const processInventoryHealthData = (inventory: StockItem[]) => {
    const health = { Healthy: 0, Low: 0, Critical: 0, Empty: 0 };
    inventory.forEach(item => {
        const threshold = item.lowStockThreshold ?? 5;
        if (item.quantity === 0) {
            health.Empty++;
        } else if (item.quantity <= threshold / 2) {
            health.Critical++;
        } else if (item.quantity <= threshold) {
            health.Low++;
        } else {
            health.Healthy++;
        }
    });
    return Object.entries(health).map(([name, value]) => ({ name, value }));
};


// --- Individual Chart Components ---

export const InventoryHealthChart: React.FC = () => {
    const { inventory } = useInventory();
    const data = useMemo(() => processInventoryHealthData(inventory), [inventory]);
    const COLORS = { Healthy: '#00C49F', Low: '#FFBB28', Critical: '#FF8042', Empty: '#FF0000' };

    return (
        <ResponsiveContainer width="100%" height={250}>
            <PieChart>
                <Pie
                    data={data}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    outerRadius={80}
                    innerRadius={60}
                    fill="#8884d8"
                    dataKey="value"
                    stroke="none"
                >
                    {data.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[entry.name as keyof typeof COLORS]} />
                    ))}
                </Pie>
                <Tooltip
                    contentStyle={{ backgroundColor: '#1A202C', border: '1px solid #4A5568', color: '#E2E8F0' }}
                    formatter={(value) => [`${value} item types`, 'Count']}
                />
                <Legend iconType="circle" />
            </PieChart>
        </ResponsiveContainer>
    );
};


const GenericBarChart: React.FC<{title: string, data: any[], dataKey: string, color: string}> = ({ title, data, dataKey, color }) => (
    <Card className="flex flex-col h-full">
        <h2 className="text-xl font-semibold text-cyan-400 mb-4">{title}</h2>
        {data.length > 0 ? (
            <div className="flex-grow">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data} margin={{ top: 5, right: 20, left: -10, bottom: 50 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#4A5568" />
                        <XAxis dataKey="name" stroke="#A0AEC0" tick={{ fontSize: 10 }} interval={0} angle={-45} textAnchor="end" />
                        <YAxis stroke="#A0AEC0" />
                        <Tooltip
                            contentStyle={{ backgroundColor: '#1A202C', border: '1px solid #4A5568' }}
                            labelStyle={{ color: '#E2E8F0' }}
                        />
                        <Bar dataKey={dataKey} fill={color} />
                    </BarChart>
                </ResponsiveContainer>
            </div>
        ) : (
            <div className="flex-grow flex items-center justify-center text-gray-500">No data available for this chart.</div>
        )}
    </Card>
);

export const TopItemsChart: React.FC = () => {
    const { logs } = useInventory();
    const { itemChartData } = processLogData(logs);
    return <GenericBarChart title="Top 10 Fast-Moving Items" data={itemChartData} dataKey="count" color="#00ffff" />;
};

export const TopPackagesChart: React.FC = () => {
    const { logs } = useInventory();
    const { packageChartData } = processLogData(logs);
    return <GenericBarChart title="Most Sold Packages" data={packageChartData} dataKey="count" color="#ff00ff" />;
};


// --- Main Charts Page Component ---

const ChartsPage: React.FC = () => {
    return (
        <div className="space-y-8">
            <h1 className="text-3xl font-bold text-cyan-300 tracking-wider">Analytics & Charts</h1>
             <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="lg:col-span-2">
                    <Card>
                        <h2 className="text-xl font-semibold text-cyan-400 mb-4">Inventory Health Overview</h2>
                        <div style={{height: '300px'}}>
                            <InventoryHealthChart />
                        </div>
                    </Card>
                </div>
                <TopItemsChart />
                <TopPackagesChart />
            </div>
        </div>
    );
};

export default ChartsPage;