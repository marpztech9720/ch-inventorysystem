import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../../services/api';
import { Order, OrderStatus, Role } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import { useInventory } from '../../contexts/InventoryContext';
import { Card, Button, Modal, Input, Select } from '../ui/common';
import { ChevronDownIcon, ClockIcon, XCircleIcon, CheckCircleIcon, InformationCircleIcon, AdjustmentsHorizontalIcon, CubeIcon, TruckIcon, HomeIcon } from '../ui/Icon';
import { PACKAGES } from '../../constants';


const ALL_STATUSES = Object.values(OrderStatus);

const statusConfig: Record<OrderStatus, { label: string; shortLabel: string; bgColor: string; textColor: string; icon: React.FC<any> }> = {
    [OrderStatus.PLACED]: { label: 'Placed', shortLabel: 'Placed', bgColor: 'bg-blue-500/20', textColor: 'text-blue-300', icon: InformationCircleIcon },
    [OrderStatus.ASSEMBLY]: { label: 'Assembly', shortLabel: 'Assembly', bgColor: 'bg-yellow-500/20', textColor: 'text-yellow-300', icon: AdjustmentsHorizontalIcon },
    [OrderStatus.PACKING]: { label: 'Packing', shortLabel: 'Packing', bgColor: 'bg-orange-500/20', textColor: 'text-orange-300', icon: CubeIcon },
    [OrderStatus.SHIPPING]: { label: 'Shipping', shortLabel: 'Shipping', bgColor: 'bg-indigo-500/20', textColor: 'text-indigo-300', icon: TruckIcon },
    [OrderStatus.ARRIVED_AT_BRANCH]: { label: 'Arrived', shortLabel: 'Arrived', bgColor: 'bg-purple-500/20', textColor: 'text-purple-300', icon: HomeIcon },
    [OrderStatus.RECEIVED]: { label: 'Received', shortLabel: 'Received', bgColor: 'bg-green-500/20', textColor: 'text-green-300', icon: CheckCircleIcon },
    [OrderStatus.CANCELLED]: { label: 'Cancelled', shortLabel: 'Cancelled', bgColor: 'bg-red-500/20', textColor: 'text-red-300', icon: XCircleIcon },
};

const OrderStatusBadge: React.FC<{ status: OrderStatus }> = ({ status }) => {
  const config = statusConfig[status];
  if (!config) return null;

  const { label, bgColor, textColor, icon: Icon } = config;

  return (
    <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-semibold ${bgColor} ${textColor}`}>
      <Icon className="w-4 h-4" />
      <span>{label}</span>
    </div>
  );
};


// --- New Stepper Component ---
const OrderStatusStepper: React.FC<{ order: Order }> = ({ order }) => {
    const STEP_ORDER = [
        OrderStatus.PLACED, OrderStatus.ASSEMBLY, OrderStatus.PACKING,
        OrderStatus.SHIPPING, OrderStatus.ARRIVED_AT_BRANCH, OrderStatus.RECEIVED,
    ];

    if (order.status === OrderStatus.CANCELLED) {
        const cancelDate = order.statusHistory.find(h => h.status === OrderStatus.CANCELLED)?.timestamp;
        return (
            <div className="flex items-center gap-3 p-2 rounded-lg bg-red-900/50 text-red-300 border border-red-500/30">
                <XCircleIcon className="w-8 h-8 flex-shrink-0" />
                <div className="text-left">
                    <p className="font-bold text-base">Order Cancelled</p>
                    {cancelDate && <p className="text-xs text-red-400">{new Date(cancelDate).toLocaleDateString()}</p>}
                </div>
            </div>
        );
    }

    const currentStatusIndex = STEP_ORDER.indexOf(order.status);

    return (
        <div className="w-full">
            <div className="flex items-start">
                {STEP_ORDER.map((status, index) => {
                    const isCompleted = currentStatusIndex > index;
                    const isCurrent = currentStatusIndex === index;
                    const isFuture = currentStatusIndex < index;
                    const Icon = statusConfig[status].icon;

                    return (
                        <React.Fragment key={status}>
                            <div className="flex flex-col items-center flex-shrink-0" title={status}>
                                <div
                                    className={`w-7 h-7 rounded-full flex items-center justify-center border-2 transition-all duration-300
                                        ${isCompleted ? 'bg-green-500 border-green-400' : ''}
                                        ${isCurrent ? 'bg-cyan-500 border-cyan-300 shadow-[0_0_10px_rgba(0,255,255,0.6)] animate-pulse' : ''}
                                        ${isFuture ? 'bg-gray-600 border-gray-500' : ''}
                                    `}
                                >
                                    <Icon className={`w-5 h-5 transition-colors
                                        ${isCompleted ? 'text-white' : ''}
                                        ${isCurrent ? 'text-white' : ''}
                                        ${isFuture ? 'text-gray-400' : ''}
                                    `} />
                                </div>
                                <p className={`text-xs mt-2 text-center font-semibold transition-colors
                                    ${isCurrent ? 'text-cyan-300' : ''}
                                    ${isCompleted ? 'text-gray-300' : ''}
                                    ${isFuture ? 'text-gray-500' : ''}
                                `}>
                                    {statusConfig[status].shortLabel}
                                </p>
                            </div>
                            {index < STEP_ORDER.length - 1 && (
                                <div className="flex-grow mt-3 mx-1">
                                    <div className={`h-1 rounded-full transition-colors duration-500
                                        ${isCompleted ? 'bg-green-500' : 'bg-gray-600'}
                                    `}/>
                                </div>
                            )}
                        </React.Fragment>
                    );
                })}
            </div>
        </div>
    );
};


const OrderStatusTimeline: React.FC<{ order: Order }> = ({ order }) => {
    const statusHistoryMap = new Map(order.statusHistory.map(h => [h.status, h]));

    return (
        <div className="pt-4 mt-4 border-t border-gray-700">
            <h4 className="font-bold text-cyan-400 mb-4">Tracking History</h4>
            <div className="relative pl-4">
                {/* Timeline vertical line */}
                <div className="absolute top-2 left-8 w-0.5 h-full bg-gray-600"></div>

                <div className="space-y-6">
                    {ALL_STATUSES.map((status) => {
                         if (order.status === OrderStatus.CANCELLED && status !== OrderStatus.CANCELLED && !statusHistoryMap.has(status)) {
                            return null;
                        }

                        const historyEntry = statusHistoryMap.get(status);
                        const isCompleted = !!historyEntry;
                        const isCurrent = order.status === status;
                        const isCancelledStep = status === OrderStatus.CANCELLED;
                        
                        const circleColor = isCancelledStep && isCompleted ? 'bg-red-500' : isCompleted ? 'bg-green-500' : isCurrent ? 'bg-cyan-500 animate-pulse' : 'bg-gray-500';

                        return (
                            <div key={status} className="relative flex items-start">
                                <div className={`absolute top-1 left-4 w-8 h-8 rounded-full flex items-center justify-center z-10 ${circleColor}`}>
                                    <div className="w-3 h-3 bg-gray-800 rounded-full"></div>
                                </div>
                                <div className="ml-16 w-full">
                                    <p className={`font-semibold ${isCancelledStep ? 'text-red-300' : isCompleted || isCurrent ? 'text-white' : 'text-gray-400'}`}>{status}</p>
                                    {isCompleted && (
                                        <div className="text-xs text-gray-400 mt-1">
                                            <p>{new Date(historyEntry.timestamp).toLocaleString()}</p>
                                            {historyEntry.notes && <p className="italic">"{historyEntry.notes}"</p>}
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};


const OrderCreationModal: React.FC<{ isOpen: boolean; onClose: () => void; onOrderCreated: () => void; }> = ({ isOpen, onClose, onOrderCreated }) => {
    const { user } = useAuth();
    const { fetchInventory } = useInventory();
    const [customerName, setCustomerName] = useState('');
    const [packageName, setPackageName] = useState('');
    const [downpayment, setDownpayment] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user || !packageName || !customerName) {
            setError('Please fill all required fields.');
            return;
        }
        setError('');
        setLoading(true);
        
        const selectedPackage = PACKAGES.find(p => p.name === packageName);
        if (!selectedPackage) {
             setError('Selected package not found.');
             setLoading(false);
             return;
        }

        const orderDetails = {
            customerName,
            packageToOrder: selectedPackage,
            downpayment: parseFloat(downpayment) || undefined,
        };

        const result = await api.createOrder(orderDetails, user);
        setLoading(false);

        if (result.success) {
            onOrderCreated();
            fetchInventory(); // Refresh inventory context after stock-out
            onClose();
        } else {
            setError(result.message);
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Create New Order">
            <form onSubmit={handleSubmit} className="space-y-4">
                <Input label="Customer Name" value={customerName} onChange={e => setCustomerName(e.target.value)} required />
                <Select label="Select Package" value={packageName} onChange={e => setPackageName(e.target.value)} required>
                    <option value="">-- Choose a package --</option>
                    {PACKAGES.map(p => <option key={p.name} value={p.name}>{p.name}</option>)}
                </Select>
                <Input label="Downpayment (₱) (Optional)" type="number" min="0" step="0.01" value={downpayment} onChange={e => setDownpayment(e.target.value)} />
                {error && <p className="text-red-400 text-sm text-center">{error}</p>}
                <div className="flex justify-end gap-4 pt-4">
                    <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
                    <Button type="submit" disabled={loading}>{loading ? 'Processing...' : 'Create Order'}</Button>
                </div>
            </form>
        </Modal>
    );
};

const UpdateStatusModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onStatusUpdated: () => void;
  order: Order | null;
}> = ({ isOpen, onClose, onStatusUpdated, order }) => {
    const { user } = useAuth();
    const [newStatus, setNewStatus] = useState<OrderStatus | ''>('');
    const [notes, setNotes] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (order) {
            const currentIndex = ALL_STATUSES.indexOf(order.status);
            const nextStatus = currentIndex < ALL_STATUSES.length - 1 ? ALL_STATUSES[currentIndex + 1] : '';
            setNewStatus(nextStatus);
            setNotes('');
            setError('');
        }
    }, [order]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user || !order || !newStatus) return;
        setLoading(true);
        setError('');
        const result = await api.updateOrderStatus(order.id, newStatus, notes, user);
        setLoading(false);
        if (result.success) {
            onStatusUpdated();
            onClose();
        } else {
            setError(result.message);
        }
    };
    
    if (!order) return null;

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`Update Order: ${order.orderNumber}`}>
            <form onSubmit={handleSubmit} className="space-y-4">
                 <p>Current Status: <span className="font-bold text-cyan-300">{order.status}</span></p>
                <Select label="New Status" value={newStatus} onChange={e => setNewStatus(e.target.value as OrderStatus)} required>
                     {ALL_STATUSES.filter(s => s !== OrderStatus.CANCELLED).map(status => (
                        <option key={status} value={status}>{status}</option>
                    ))}
                </Select>
                <Input label="Notes (Optional)" value={notes} onChange={e => setNotes(e.target.value)} />
                {error && <p className="text-red-400 text-sm text-center">{error}</p>}
                <div className="flex justify-end gap-4 pt-4">
                    <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
                    <Button type="submit" disabled={loading}>{loading ? 'Updating...' : 'Update Status'}</Button>
                </div>
            </form>
        </Modal>
    );
};

const CancelOrderModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    order: Order | null;
    loading: boolean;
    error: string | null;
    notes: string;
    setNotes: (notes: string) => void;
    downpayment: string;
    setDownpayment: (dp: string) => void;
    isConfirmed: boolean;
    setIsConfirmed: (confirmed: boolean) => void;
}> = ({ isOpen, onClose, onConfirm, order, loading, error, notes, setNotes, downpayment, setDownpayment, isConfirmed, setIsConfirmed }) => {
    if (!order) return null;
    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`Cancel Order: ${order.orderNumber}`}>
            <div className="space-y-4">
                <p>To cancel this order, please confirm the items have been returned to inventory and process any down payment returns.</p>
                
                <div className="p-3 bg-gray-800/70 border border-gray-600 rounded-md">
                    <label className="flex items-center cursor-pointer">
                        <input
                            type="checkbox"
                            checked={isConfirmed}
                            onChange={(e) => setIsConfirmed(e.target.checked)}
                            className="h-5 w-5 rounded bg-gray-700 border-gray-500 text-cyan-500 focus:ring-cyan-500"
                        />
                        <span className="ml-3 text-white font-semibold">Confirm items have been returned to inventory.</span>
                    </label>
                </div>

                <Input 
                    label="Downpayment Returned (₱)" 
                    type="number"
                    min="0"
                    step="0.01"
                    value={downpayment}
                    onChange={e => setDownpayment(e.target.value)}
                />
                
                 <div>
                    <label htmlFor="cancellation-notes" className="block text-sm font-medium text-cyan-300 mb-1">Cancellation Notes (Optional)</label>
                    <textarea
                        id="cancellation-notes"
                        rows={3}
                        className="w-full bg-gray-800 border-2 border-gray-600 rounded-md p-2 text-gray-100 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-all duration-300"
                        placeholder="Reason for cancellation..."
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                    ></textarea>
                </div>

                {error && <p className="text-red-400 text-sm text-center mt-2">{error}</p>}
                
                <div className="flex justify-end gap-4 pt-4">
                    <Button variant="secondary" onClick={onClose} disabled={loading}>Back</Button>
                    <Button variant="danger" onClick={onConfirm} disabled={loading || !isConfirmed}>
                        {loading ? 'Cancelling...' : 'Confirm Cancellation'}
                    </Button>
                </div>
            </div>
        </Modal>
    );
};

const OrderTrackerPage: React.FC = () => {
    const { user } = useAuth();
    const { fetchInventory } = useInventory();
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [expandedOrders, setExpandedOrders] = useState<Set<string>>(new Set());
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
    const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
    const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
    const [apiMessage, setApiMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // State for CancelOrderModal
    const [cancellationNotes, setCancellationNotes] = useState('');
    const [downpaymentReturned, setDownpaymentReturned] = useState('');
    const [itemsReturnedConfirmed, setItemsReturnedConfirmed] = useState(false);
    
    const canUpdateAndCancel = user?.role === Role.ADMIN || user?.role === Role.ADMINISTRATOR || user?.role === Role.MANAGER;

    const fetchOrders = useCallback(async () => {
        setLoading(true);
        try {
            const data = await api.fetchOrders();
            setOrders(data);
        } catch (e) {
            setError('Failed to fetch orders.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchOrders();
    }, [fetchOrders]);

    const showApiMessage = (text: string, type: 'success' | 'error') => {
        setApiMessage({ text, type });
        setTimeout(() => setApiMessage(null), 4000);
    };
    
    const toggleOrderExpansion = (orderId: string) => {
        setExpandedOrders(prev => {
            const newSet = new Set(prev);
            if (newSet.has(orderId)) newSet.delete(orderId);
            else newSet.add(orderId);
            return newSet;
        });
    };

    const handleOpenUpdateModal = (order: Order) => {
        setSelectedOrder(order);
        setError('');
        setIsUpdateModalOpen(true);
    };
    
    const handleOpenCancelModal = (order: Order) => {
        setSelectedOrder(order);
        setError(''); // Clear previous errors
        setCancellationNotes('');
        setDownpaymentReturned(order.downpayment?.toString() || '0');
        setItemsReturnedConfirmed(false);
        setIsCancelModalOpen(true);
    };

    const handleConfirmCancel = async () => {
        if (!user || !selectedOrder) return;
        if (!itemsReturnedConfirmed) {
            setError('You must confirm items have been returned to inventory.');
            return;
        }
        
        setIsSubmitting(true);
        setError('');
        
        const cancellationDetails = {
            notes: cancellationNotes,
            downpaymentReturned: parseFloat(downpaymentReturned) || 0
        };

        const result = await api.cancelOrder(selectedOrder.id, cancellationDetails, user);

        setIsSubmitting(false);
        if (result.success) {
            setIsCancelModalOpen(false);
            showApiMessage(result.message, 'success');
            fetchOrders();
            fetchInventory();
        } else {
            setError(result.message); // Show error inside the modal
        }
    };


    if (loading && orders.length === 0) return <div className="text-center text-cyan-300">Loading Orders...</div>;
    if (error && !isCancelModalOpen) return <div className="text-center text-red-400">{error}</div>;

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-bold text-cyan-300 tracking-wider">Order Tracker</h1>
                <Button onClick={() => setIsCreateModalOpen(true)}>Create New Order</Button>
            </div>
            
            {apiMessage && (
                <div className={`p-3 rounded-md text-center mb-4 transition-opacity duration-300 ${apiMessage.type === 'success' ? 'bg-green-500/30 text-green-300' : 'bg-red-500/30 text-red-300'}`}>
                    {apiMessage.text}
                </div>
            )}

            <div className="space-y-4">
                {orders.map(order => {
                    const isExpanded = expandedOrders.has(order.id);
                    const isCompleted = order.status === OrderStatus.RECEIVED;
                    const isCancelled = order.status === OrderStatus.CANCELLED;
                    const isTerminal = isCompleted || isCancelled;
                    const isCancellable = ![OrderStatus.SHIPPING, OrderStatus.ARRIVED_AT_BRANCH, OrderStatus.RECEIVED, OrderStatus.CANCELLED].includes(order.status);


                    return (
                        <Card key={order.id} className={`transition-all duration-300 ${isTerminal ? 'opacity-70' : ''} ${isCancelled ? 'border-red-500/20' : isCompleted ? 'border-green-500/20' : ''}`}>
                            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                                <div className="flex-grow">
                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-2">
                                        <p className="font-bold text-lg text-white">{order.orderNumber}</p>
                                        <OrderStatusBadge status={order.status} />
                                    </div>
                                    <p className="text-sm text-gray-400">Customer: {order.customerName}</p>
                                    <p className="text-sm text-gray-400">Total Components: <span className="font-bold text-white">{order.items.length} distinct items</span></p>
                                    {order.downpayment && (
                                        <p className="text-sm text-gray-400">Downpayment: <span className="font-bold text-cyan-300">₱{order.downpayment.toFixed(2)}</span></p>
                                    )}
                                    <div className="flex items-center gap-2 text-xs text-gray-500 mt-1">
                                        <ClockIcon className="w-4 h-4" />
                                        <span>{new Date(order.createdAt).toLocaleDateString()}</span>
                                    </div>
                                </div>
                                <div className="flex items-center gap-4 w-full sm:w-auto">
                                    <Button variant="secondary" onClick={() => toggleOrderExpansion(order.id)} className="py-2 px-3">
                                        Details
                                        <ChevronDownIcon className={`w-5 h-5 ml-1 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                                    </Button>
                                    {canUpdateAndCancel && !isTerminal && (
                                        <>
                                            {isCancellable && (
                                                <Button onClick={() => handleOpenCancelModal(order)} variant="danger" className="py-2 px-3">
                                                    Cancel
                                                </Button>
                                            )}
                                            <Button onClick={() => handleOpenUpdateModal(order)} className="py-2 px-3">Update</Button>
                                        </>
                                    )}
                                </div>
                            </div>
                            <div className="mt-4">
                                <OrderStatusStepper order={order} />
                            </div>
                             <div className={`overflow-hidden transition-[max-height] duration-500 ease-in-out ${isExpanded ? 'max-h-[50rem]' : 'max-h-0'}`}>
                                <OrderStatusTimeline order={order} />
                            </div>
                        </Card>
                    );
                })}
            </div>

            <OrderCreationModal 
                isOpen={isCreateModalOpen}
                onClose={() => setIsCreateModalOpen(false)}
                onOrderCreated={fetchOrders}
            />

            <UpdateStatusModal
                isOpen={isUpdateModalOpen}
                onClose={() => setIsUpdateModalOpen(false)}
                onStatusUpdated={fetchOrders}
                order={selectedOrder}
            />

            <CancelOrderModal
                isOpen={isCancelModalOpen}
                onClose={() => setIsCancelModalOpen(false)}
                onConfirm={handleConfirmCancel}
                order={selectedOrder}
                loading={isSubmitting}
                error={error}
                notes={cancellationNotes}
                setNotes={setCancellationNotes}
                downpayment={downpaymentReturned}
                setDownpayment={setDownpaymentReturned}
                isConfirmed={itemsReturnedConfirmed}
                setIsConfirmed={setItemsReturnedConfirmed}
            />
        </div>
    );
};

export default OrderTrackerPage;
