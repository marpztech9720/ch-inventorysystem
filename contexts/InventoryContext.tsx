import React, { createContext, useState, useContext, ReactNode, useCallback, useEffect } from 'react';
import { StockItem, LogEntry, User, Notification, Role, Order } from '../types';
import { api } from '../services/api';
import { useAuth } from './AuthContext';
import { generateUniqueId } from '../services/utils';
import { ITEM_LIST as DEFAULT_ITEM_LIST, ACCESSORIES_LIST as DEFAULT_ACCESSORIES_LIST, OTHERS_LIST as DEFAULT_OTHERS_LIST } from '../constants';


interface InventoryContextType {
  inventory: StockItem[];
  logs: LogEntry[];
  orders: Order[];
  notifications: Notification[];
  loading: boolean;
  error: string | null;
  // System Status
  systemStatus: string;
  updateSystemStatus: (newMessage: string) => Promise<{ success: boolean; message: string; }>;
  // Inventory
  fetchInventory: () => Promise<void>;
  addStock: (itemsToAdd: { name: string, category: any, quantity: number, dafoxName?: string }[]) => Promise<{success: boolean, message: string}>;
  removeStock: (itemsToRemove: { name: string, quantity: number }[], reason: string) => Promise<{success: boolean, message: string}>;
  updateLowStockThreshold: (itemName: string, threshold: number) => Promise<{ success: boolean; message: string }>;
  // Logs
  fetchLogs: () => Promise<void>;
  // Orders
  fetchOrders: () => Promise<void>;
  createOrder: (orderDetails: { customerName: string; packageToOrder: { name: string; components: { name: string; quantity: number; }[]; }; downpayment?: number; }) => Promise<{ success: boolean; message: string; order?: Order; }>;
  updateOrderStatus: (orderId: string, newStatus: import('../types').OrderStatus, notes: string) => Promise<{ success: boolean; message: string; }>;
  cancelOrder: (orderId: string, cancellationDetails: { notes: string; downpaymentReturned: number; }) => Promise<{ success: boolean; message: string; }>;
  // Notifications
  addNotification: (message: string, type: Notification['type'], link?: string) => void;
  dismissNotification: (id: string) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  // Item Lists Management
  itemList: string[];
  accessoriesList: string[];
  othersList: string[];
  addItemToList: (category: 'ItemList' | 'Accessories' | 'Others', itemName: string) => Promise<{ success: boolean; message: string }>;
  removeItemFromList: (category: 'ItemList' | 'Accessories' | 'Others', itemName: string) => Promise<{ success: boolean; message: string }>;
}

const InventoryContext = createContext<InventoryContextType | undefined>(undefined);

export const InventoryProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const [inventory, setInventory] = useState<StockItem[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [systemStatus, setSystemStatus] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // --- Editable Item Lists ---
  const getListFromStorage = (key: string, defaultList: string[]): string[] => {
      try {
          const stored = localStorage.getItem(key);
          if (stored) {
              const parsed = JSON.parse(stored);
              if (Array.isArray(parsed) && parsed.every(item => typeof item === 'string')) {
                  return parsed;
              }
          }
      } catch (e) {
          console.error(`Failed to load ${key} from storage`, e);
      }
      return defaultList;
  };

  const [itemList, setItemList] = useState<string[]>(() => getListFromStorage('custom_itemList', DEFAULT_ITEM_LIST));
  const [accessoriesList, setAccessoriesList] = useState<string[]>(() => getListFromStorage('custom_accessoriesList', DEFAULT_ACCESSORIES_LIST));
  const [othersList, setOthersList] = useState<string[]>(() => getListFromStorage('custom_othersList', DEFAULT_OTHERS_LIST));
  
  useEffect(() => { localStorage.setItem('custom_itemList', JSON.stringify(itemList)); }, [itemList]);
  useEffect(() => { localStorage.setItem('custom_accessoriesList', JSON.stringify(accessoriesList)); }, [accessoriesList]);
  useEffect(() => { localStorage.setItem('custom_othersList', JSON.stringify(othersList)); }, [othersList]);

  const addItemToList = async (category: 'ItemList' | 'Accessories' | 'Others', itemName: string): Promise<{ success: boolean; message: string }> => {
      if (!itemName.trim()) {
          return { success: false, message: 'Item name cannot be empty.' };
      }
      const normalizedItemName = itemName.trim();
      
      const listSetters = {
          ItemList: { list: itemList, setter: setItemList },
          Accessories: { list: accessoriesList, setter: setAccessoriesList },
          Others: { list: othersList, setter: setOthersList },
      };
      
      const { list, setter } = listSetters[category];
      
      if (list.some(item => item.toLowerCase() === normalizedItemName.toLowerCase())) {
          return { success: false, message: `Item "${normalizedItemName}" already exists in this category.` };
      }
      
      setter(prevList => [...prevList, normalizedItemName].sort());
      
      return { success: true, message: `Item "${normalizedItemName}" added successfully.` };
  };

  const removeItemFromList = async (category: 'ItemList' | 'Accessories' | 'Others', itemName: string): Promise<{ success: boolean; message: string }> => {
      const stockItem = inventory.find(i => i.name === itemName);
      if (stockItem && stockItem.quantity > 0) {
          return { success: false, message: `Cannot remove "${itemName}" as it has stock (${stockItem.quantity}). Please remove stock first.` };
      }

      const listSetters = {
          ItemList: { setter: setItemList },
          Accessories: { setter: setAccessoriesList },
          Others: { setter: setOthersList },
      };

      const { setter } = listSetters[category];
      setter(prevList => prevList.filter(item => item !== itemName));

      return { success: true, message: `Item "${itemName}" removed successfully.` };
  };

  const addNotification = useCallback((message: string, type: Notification['type'], link?: string) => {
      const newNotification: Notification = {
          id: generateUniqueId(),
          message,
          type,
          link,
          read: false,
          timestamp: new Date(),
      };
      setNotifications(prev => [newNotification, ...prev]);
  }, []);

  // --- System Status ---
  const fetchSystemStatus = useCallback(async () => {
    try {
        const message = await api.fetchSystemStatus();
        setSystemStatus(message);
    } catch (err) {
        setSystemStatus('Error fetching system status.');
    }
  }, []);

  const updateSystemStatus = async (newMessage: string) => {
      if (!user) return { success: false, message: "User not authenticated" };
      const result = await api.updateSystemStatus(newMessage, user);
      if (result.success) {
          setSystemStatus(newMessage);
          addNotification(`System status updated by ${user.username}: "${newMessage}"`, 'info', '/dashboard');
      }
      return result;
  };

  // --- Inventory ---
  const fetchInventory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.fetchInventory();
      setInventory(data);
    } catch (err) {
      setError('Failed to fetch inventory.');
    } finally {
      setLoading(false);
    }
  }, []);

  const addStock = async (itemsToAdd: { name: string, category: any, quantity: number, dafoxName?: string }[]) => {
      if (!user) return { success: false, message: 'User not authenticated' };
      const result = await api.addStock(itemsToAdd, user);
      if (result.success) {
          addNotification(`${itemsToAdd.map(i => `${i.quantity} x ${i.name}`).join(', ')} added to stock.`, 'success', '/inventory');
          await fetchInventory();
          await fetchLogs();
      }
      return result;
  };

  const removeStock = async (itemsToRemove: { name: string, quantity: number }[], reason: string) => {
      if (!user) return { success: false, message: 'User not authenticated' };
      
      const oldInventory = JSON.parse(JSON.stringify(inventory)); // Deep copy for comparison
      const result = await api.removeStock(itemsToRemove, user, reason);
      
      if (result.success) {
          const newInventory = await api.fetchInventory();
          setInventory(newInventory);
          await fetchLogs();
          
          itemsToRemove.forEach(item => {
              const oldItem = oldInventory.find((i: StockItem) => i.name === item.name);
              const newItem = newInventory.find(i => i.name === item.name);
              const threshold = newItem?.lowStockThreshold ?? 5;
              
              if (newItem && oldItem && oldItem.quantity > threshold && newItem.quantity <= threshold) {
                  addNotification(`Stock for "${item.name}" is low (${newItem.quantity} remaining).`, 'warning', '/inventory');
              }
          });
      }
      return result;
  };

  const updateLowStockThreshold = async (itemName: string, threshold: number) => {
    if (!user) return { success: false, message: 'User not authenticated' };
    if (user.role !== Role.ADMIN && user.role !== Role.ADMINISTRATOR) {
        return { success: false, message: 'Permission denied. Administrative access required.' };
    }
    const oldInventory = JSON.parse(JSON.stringify(inventory));
    const result = await api.updateLowStockThreshold(itemName, threshold);
    if (result.success) {
        await fetchInventory(); // Refetches entire inventory to get updated item
        const item = oldInventory.find((i: StockItem) => i.name === itemName);
        if (item && item.quantity <= threshold && item.quantity > (item.lowStockThreshold ?? 5)) {
            addNotification(`"${itemName}" is now considered low in stock due to new threshold.`, 'warning', '/inventory');
        }
    }
    return result;
  };

  // --- Logs ---
  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.fetchLogs();
      setLogs(data);
    } catch (err) {
      setError('Failed to fetch logs.');
    } finally {
      setLoading(false);
    }
  }, []);

  // --- Orders ---
  const fetchOrders = useCallback(async () => {
      setLoading(true);
      setError(null);
      try {
          const data = await api.fetchOrders();
          setOrders(data);
      } catch (e) {
          setError("Failed to fetch orders");
      } finally {
          setLoading(false);
      }
  }, []);

  const createOrder = async (orderDetails: { customerName: string; packageToOrder: { name: string; components: any[]; }; downpayment?: number; }) => {
      if (!user) return { success: false, message: "User not authenticated" };
      const result = await api.createOrder(orderDetails, user);
      if (result.success) {
          addNotification(`New order ${result.order?.orderNumber} created for ${orderDetails.customerName}.`, 'success', '/orders');
          await fetchOrders();
          await fetchInventory();
      }
      return result;
  };

  const updateOrderStatus = async (orderId: string, newStatus: import('../types').OrderStatus, notes: string) => {
      if (!user) return { success: false, message: "User not authenticated" };
      const result = await api.updateOrderStatus(orderId, newStatus, notes, user);
      if (result.success) {
          const order = orders.find(o => o.id === orderId);
          addNotification(`Order ${order?.orderNumber} status updated to: ${newStatus}`, 'info', '/orders');
          await fetchOrders();
      }
      return result;
  };
  
  const cancelOrder = async (orderId: string, cancellationDetails: { notes: string; downpaymentReturned: number; }) => {
      if (!user) return { success: false, message: "User not authenticated" };
      const result = await api.cancelOrder(orderId, cancellationDetails, user);
      if (result.success) {
          const order = orders.find(o => o.id === orderId);
          addNotification(`Order ${order?.orderNumber} has been cancelled.`, 'error', '/orders');
          await fetchOrders();
          await fetchInventory(); // Stock is returned
      }
      return result;
  };

  // --- Notifications ---
  const dismissNotification = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };
  
  const markAsRead = (id: string) => {
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const markAllAsRead = () => {
      setNotifications(prev => prev.map(n => ({...n, read: true})));
  };

  // --- Effect for Initial Data Load ---
  useEffect(() => {
      if (isAuthenticated) {
          fetchInventory();
          fetchLogs();
          fetchOrders();
          fetchSystemStatus();
      } else {
          setInventory([]);
          setLogs([]);
          setNotifications([]);
          setOrders([]);
          setSystemStatus('');
      }
  }, [isAuthenticated, fetchInventory, fetchLogs, fetchOrders, fetchSystemStatus]);

  return (
    <InventoryContext.Provider value={{ 
        inventory, logs, orders, notifications, loading, error, 
        systemStatus, updateSystemStatus,
        fetchInventory, addStock, removeStock, updateLowStockThreshold,
        fetchLogs,
        fetchOrders, createOrder, updateOrderStatus, cancelOrder,
        addNotification, dismissNotification, markAsRead, markAllAsRead,
        itemList, accessoriesList, othersList, addItemToList, removeItemFromList
    }}>
      {children}
    </InventoryContext.Provider>
  );
};

export const useInventory = (): InventoryContextType => {
  const context = useContext(InventoryContext);
  if (context === undefined) {
    throw new Error('useInventory must be used within an InventoryProvider');
  }
  return context;
};