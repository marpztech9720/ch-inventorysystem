import React, { useState, useEffect, useMemo } from 'react';
import { NavLink } from 'react-router-dom';
import { Card, Input, Button } from '../ui/common';
import { useAuth } from '../../contexts/AuthContext';
import { useInventory } from '../../contexts/InventoryContext';
import { InventoryHealthChart, TopItemsChart, TopPackagesChart } from './ChartsPage';
import { Role, StockItem, LogEntry } from '../../types';
import { ALL_NAV_LINKS } from '../../constants';
import { ArrowUpCircleIcon, ArrowDownCircleIcon, InformationCircleIcon, AdjustmentsHorizontalIcon, ExclamationTriangleIcon, PencilIcon } from '../ui/Icon';
import TaskList from './TaskList';

const useTypingEffect = (text: string, speed = 50) => {
    const [displayedText, setDisplayedText] = useState('');
    useEffect(() => {
        setDisplayedText('');
        if (text) {
            let i = 0;
            const intervalId = setInterval(() => {
                setDisplayedText(prev => prev + text.charAt(i));
                i++;
                if (i >= text.length) {
                    clearInterval(intervalId);
                }
            }, speed);
            return () => clearInterval(intervalId);
        }
    }, [text, speed]);
    return displayedText;
};

const Widget: React.FC<{children: React.ReactNode, className?: string, title: string}> = ({ children, className, title }) => (
    <div className={`bg-gray-800/60 border border-cyan-500/20 p-4 rounded-lg shadow-[0_0_15px_rgba(0,255,255,0.1),inset_0_0_10px_rgba(0,255,255,0.05)] backdrop-blur-sm flex flex-col transition-all duration-300 hover:border-cyan-500/40 hover:shadow-[0_0_20px_rgba(0,255,255,0.2)] animate-pulse-once ${className}`}>
        <h2 className="text-lg font-bold text-cyan-300 tracking-wider mb-3 border-b-2 border-cyan-500/20 pb-2">{title}</h2>
        <div className="flex-grow">
            {children}
        </div>
    </div>
);

const SystemStatusWidget = () => {
    const { user } = useAuth();
    const { systemStatus, updateSystemStatus } = useInventory();
    const isAdmin = user?.role === Role.ADMIN || user?.role === Role.ADMINISTRATOR;

    const [isLoading, setIsLoading] = useState(!systemStatus);
    const [isEditing, setIsEditing] = useState(false);
    const [editValue, setEditValue] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        if (systemStatus) {
            setIsLoading(false);
        }
    }, [systemStatus]);

    const handleEdit = () => {
        setEditValue(systemStatus);
        setIsEditing(true);
    };

    const handleCancel = () => {
        setIsEditing(false);
        setError('');
    };

    const handleSave = async () => {
        setError('');
        const result = await updateSystemStatus(editValue);
        if (result.success) {
            setIsEditing(false);
        } else {
            setError(result.message);
        }
    };

    const displayedStatusText = useTypingEffect(systemStatus, 50);

    return (
        <Widget title="System Status" className="col-span-1 md:col-span-2">
            <p className="text-gray-300 mb-2 text-lg">Welcome, Operator <span className="text-cyan-300 font-bold">{user?.username}</span>.</p>
            <p className="text-gray-400 text-sm mb-4">Role confirmed: <span className="text-white">{user?.role}</span></p>
            
            {isEditing ? (
                <div className="space-y-2 animate-fadeIn">
                    <Input
                        label="Announcement Message"
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        aria-label="System status message"
                        autoFocus
                    />
                    {error && <p className="text-red-400 text-xs text-center animate-pulse">{error}</p>}
                    <div className="flex gap-2 justify-end">
                        <Button onClick={handleCancel} variant="secondary" className="py-1 px-3 text-sm">Cancel</Button>
                        <Button onClick={handleSave} className="py-1 px-3 text-sm">Save</Button>
                    </div>
                </div>
            ) : (
                <div className="flex items-start justify-between">
                    <div className="bg-black/30 p-2 rounded-md font-mono text-sm text-green-400 flex-grow min-h-[44px]">
                        {isLoading ? (
                            <span className="animate-pulse">&gt; Loading status...</span>
                        ) : (
                            <>
                                <span className="animate-pulse">&gt; </span>
                                {displayedStatusText}
                                <span className="inline-block w-2 h-4 bg-green-400 animate-pulse ml-1"></span>
                            </>
                        )}
                    </div>
                    {isAdmin && !isLoading && (
                        <button onClick={handleEdit} className="ml-2 p-2 text-gray-400 hover:text-cyan-300 transition-colors flex-shrink-0" aria-label="Edit system status">
                            <PencilIcon className="w-5 h-5" />
                        </button>
                    )}
                </div>
            )}
        </Widget>
    );
};

const QuickActionsWidget = () => {
    const { user, hasPermission } = useAuth();
    if (!user) return null;
    
    const actions = useMemo(() => {
        const actionMap: Record<string, boolean> = {
            '/stock-in': true,
            '/stock-out': true,
            '/inventory': true,
            '/logs': true,
        };
        return ALL_NAV_LINKS.filter(link => actionMap[link.path] && hasPermission(link.permission));
    }, [user, hasPermission]);

    return (
        <Widget title="Quick Actions" className="col-span-1 md:col-span-2">
            <div className="grid grid-cols-2 gap-3">
                {actions.map(action => (
                    <NavLink
                        key={action.path}
                        to={action.path}
                        className="flex flex-col items-center justify-center p-3 bg-gray-700/50 rounded-md text-cyan-300 hover:bg-cyan-900/70 hover:text-white transition-all duration-300 group"
                    >
                        <action.icon className="h-8 w-8 mb-1 text-cyan-400 group-hover:scale-110 transition-transform"/>
                        <span className="text-sm font-semibold">{action.label}</span>
                    </NavLink>
                ))}
            </div>
        </Widget>
    );
};

const PriorityAlertsWidget = () => {
    const { inventory } = useInventory();
    const alerts = useMemo(() => {
        return inventory
            .filter(item => item.quantity === 0 || item.quantity <= (item.lowStockThreshold ?? 5))
            .sort((a,b) => a.quantity - b.quantity)
            .slice(0, 5);
    }, [inventory]);

    return (
        <Widget title="Priority Alerts" className="col-span-1 md:col-span-3">
            {alerts.length === 0 ? (
                <div className="flex items-center justify-center h-full text-gray-500">No critical alerts.</div>
            ) : (
                <ul className="space-y-2">
                    {alerts.map(item => {
                         const isOutOfStock = item.quantity === 0;
                         const isCritical = !isOutOfStock && item.quantity <= (item.lowStockThreshold ?? 5) / 2;
                        return (
                        <li key={item.name} className={`flex items-center justify-between p-2 rounded-md text-sm ${isOutOfStock ? 'bg-red-900/50' : 'bg-yellow-900/50'}`}>
                            <div className="flex items-center gap-2">
                                <ExclamationTriangleIcon className={`h-5 w-5 flex-shrink-0 ${isOutOfStock ? 'text-red-400' : 'text-yellow-400'}`}/>
                                <span className="font-medium text-white">{item.name}</span>
                            </div>
                            <span className={`font-bold px-2 py-0.5 rounded-full text-xs ${isOutOfStock ? 'bg-red-500/80 text-white' : 'bg-yellow-500/80 text-gray-900'}`}>
                                {isOutOfStock ? 'OUT OF STOCK' : `LOW: ${item.quantity}`}
                            </span>
                        </li>
                    )})}
                </ul>
            )}
        </Widget>
    );
};

const RecentActivityWidget = () => {
    const { logs } = useInventory();
    const recentLogs = useMemo(() => logs.slice(0, 4), [logs]);
    
    const logIcons: Record<string, React.FC<any>> = {
        'Stock-In': ArrowDownCircleIcon,
        'Stock-Out': ArrowUpCircleIcon,
        'Information': InformationCircleIcon,
        'Adjustment': AdjustmentsHorizontalIcon,
    };
    
    return (
        <Widget title="Recent Activity" className="col-span-1 md:col-span-3">
            <ul className="space-y-2">
                {recentLogs.map(log => {
                    const Icon = logIcons[log.type];
                    return (
                        <li key={log.id} className="flex items-start gap-3 p-2 bg-gray-900/40 rounded-md text-sm">
                            <Icon className="h-5 w-5 mt-0.5 text-cyan-400 flex-shrink-0"/>
                            <div>
                                <p className="text-gray-300">{log.details}</p>
                                <p className="text-xs text-gray-500">{new Date(log.timestamp).toLocaleTimeString()} by {log.user}</p>
                            </div>
                        </li>
                    )
                })}
            </ul>
        </Widget>
    );
};


const DashboardPage: React.FC = () => {
  return (
    <div className="space-y-6">
       <style>{`
        @keyframes pulse-once {
            0% { box-shadow: 0 0 0 0 rgba(0, 255, 255, 0.3); }
            70% { box-shadow: 0 0 15px 10px rgba(0, 255, 255, 0); }
            100% { box-shadow: 0 0 0 0 rgba(0, 255, 255, 0); }
        }
        .animate-pulse-once {
            animation: pulse-once 1s ease-out;
        }
       `}</style>
      <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-6 gap-6">
        <SystemStatusWidget />
        <QuickActionsWidget />
        <Widget title="Inventory Health" className="col-span-1 md:col-span-2 lg:col-span-2">
            <InventoryHealthChart />
        </Widget>
        <TaskList />
        <PriorityAlertsWidget />
        <RecentActivityWidget />

        <div className="col-span-1 md:col-span-4 lg:grid-cols-3">
            <TopItemsChart />
        </div>
        <div className="col-span-1 md:col-span-4 lg:grid-cols-3">
            <TopPackagesChart />
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;