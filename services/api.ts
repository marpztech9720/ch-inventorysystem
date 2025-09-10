import { User, Role, InventoryItem, LogEntry, LogType, StockItem, Order, OrderStatus, Permission } from '../types';
import { ITEM_LIST, ACCESSORIES_LIST, OTHERS_LIST, ITEM_IMAGES, DEFAULT_ROLE_PERMISSIONS, PACKAGES } from '../constants';
import { generateSerialNumber, generateBarcode, generateUniqueId } from './utils';

// --- MOCK DATABASE ---

// --- Dynamic Role Permissions ---
let rolePermissions: Record<Role, Permission[]> = (() => {
    try {
        const stored = localStorage.getItem('role_permissions');
        if (stored) {
            return JSON.parse(stored);
        }
    } catch (e) {
        console.error("Failed to load role permissions from localStorage", e);
    }
    // If nothing in storage or parsing fails, use defaults and save to storage
    localStorage.setItem('role_permissions', JSON.stringify(DEFAULT_ROLE_PERMISSIONS));
    return DEFAULT_ROLE_PERMISSIONS;
})();


let users: User[] = [
  { 
    id: '1', 
    username: 'admin', 
    role: Role.ADMIN, 
    permissions: [], // Will be populated dynamically
    password: 'chrometech', 
    loginHistory: [
      { timestamp: new Date(Date.now() - 86400000 * 2), sourceIp: '198.51.100.1' },
      { timestamp: new Date(Date.now() - 86400000 * 5), sourceIp: '203.0.113.25' }
    ] 
  },
  { 
    id: '2', 
    username: 'manager', 
    role: Role.MANAGER, 
    permissions: [],
    password: 'managerpass', 
    loginHistory: [
      { timestamp: new Date(Date.now() - 86400000 * 1), sourceIp: '192.168.1.101' }
    ] 
  },
  { 
    id: '3', 
    username: 'hr', 
    role: Role.HR, 
    permissions: [],
    password: 'hrpass', 
    loginHistory: [] 
  },
  { 
    id: '4', 
    username: 'sales', 
    role: Role.SALES_STAFF, 
    permissions: [],
    password: 'salespass', 
    loginHistory: [] 
  },
    { 
    id: '5', 
    username: 'saleshead', 
    role: Role.SALES_HEAD, 
    permissions: [],
    password: 'salesheadpass', 
    loginHistory: [] 
  },
  { 
    id: '6', 
    username: 'tech', 
    role: Role.TECHNICAL_STAFF, 
    permissions: [],
    password: 'techpass', 
    loginHistory: [] 
  },
  { 
    id: '7', 
    username: 'techhead', 
    role: Role.TECHNICAL_HEAD, 
    permissions: [],
    password: 'techheadpass', 
    loginHistory: [] 
  },
  { 
    id: '8', 
    username: 'builder1', 
    role: Role.BUILDER_1, 
    permissions: [],
    password: 'builder1pass', 
    loginHistory: [] 
  },
  { 
    id: '9', 
    username: 'builder2', 
    role: Role.BUILDER_2, 
    permissions: [],
    password: 'builder2pass', 
    loginHistory: [] 
  },
  { 
    id: '10', 
    username: 'administrator', 
    role: Role.ADMINISTRATOR, 
    permissions: [],
    password: 'adminpass', 
    loginHistory: [] 
  },
];

// Sync initial users array with the loaded role permissions
users = users.map(user => ({
    ...user,
    permissions: rolePermissions[user.role] || []
}));


// Helper to get lists from storage, making the mock API aware of custom items
const getListFromStorage = (key: string, defaultList: string[]): string[] => {
    try {
        const stored = localStorage.getItem(key);
        if (stored) {
            const parsed = JSON.parse(stored);
            if (Array.isArray(parsed) && parsed.every(item => typeof item === 'string')) {
                // Use stored list if it exists and is valid
                return parsed;
            }
        }
    } catch (e) {
        console.error(`Failed to load ${key} from storage for API mock`, e);
    }
    // Fallback to default list if nothing valid is in storage
    return defaultList;
};

const MASTER_ITEM_LIST = getListFromStorage('custom_itemList', ITEM_LIST);
const MASTER_ACCESSORIES_LIST = getListFromStorage('custom_accessoriesList', ACCESSORIES_LIST);
const MASTER_OTHERS_LIST = getListFromStorage('custom_othersList', OTHERS_LIST);
const ALL_ITEMS = [...new Set([...MASTER_ITEM_LIST, ...MASTER_ACCESSORIES_LIST, ...MASTER_OTHERS_LIST])];


const initialInventory: StockItem[] = ALL_ITEMS.map((name, index) => {
    const instances: InventoryItem[] = Array.from({ length: 15 }).map(() => ({
        id: crypto.randomUUID(),
        name,
        serial: name === 'Dafoxtech Eloading Board' ? `DAFOX-${generateBarcode().substring(0,6)}` : generateSerialNumber(),
        barcode: generateBarcode(),
        category: 'ItemList', // Simplified for mock
        image: ITEM_IMAGES[name] || ITEM_IMAGES.default
    }));
    return {
        name,
        quantity: instances.length,
        category: 'ItemList',
        image: ITEM_IMAGES[name] || ITEM_IMAGES.default,
        instances,
        lowStockThreshold: (index % 4 === 0) ? 7 : 5, // Default low stock thresholds
    };
});


let inventory: StockItem[] = initialInventory;

let logs: LogEntry[] = [
  {
    id: 'log1',
    timestamp: new Date(),
    user: 'system',
    type: LogType.INFO,
    details: 'System initialized with mock data.',
    items: [],
  },
];

let systemStatusMessage: string = 'System nominal. All channels clear.';

let orders: Order[] = [
  {
    id: 'order1',
    orderNumber: 'ORD-20231027-A4B1',
    customerName: 'Cyberdyne Systems',
    items: PACKAGES[0].components,
    status: OrderStatus.SHIPPING,
    createdAt: new Date(Date.now() - 86400000 * 3), // 3 days ago
    downpayment: 500,
    statusHistory: [
      { status: OrderStatus.PLACED, timestamp: new Date(Date.now() - 86400000 * 3) },
      { status: OrderStatus.ASSEMBLY, timestamp: new Date(Date.now() - 86400000 * 2) },
      { status: OrderStatus.PACKING, timestamp: new Date(Date.now() - 86400000 * 1) },
      { status: OrderStatus.SHIPPING, timestamp: new Date(Date.now() - 86400000 * 1 + 3600000) }, // 1 hour after packing
    ]
  },
  {
    id: 'order2',
    orderNumber: 'ORD-20231026-C8D2',
    customerName: 'Tyrell Corporation',
    items: PACKAGES[2].components,
    status: OrderStatus.ASSEMBLY,
    createdAt: new Date(Date.now() - 86400000 * 1), // 1 day ago
    statusHistory: [
      { status: OrderStatus.PLACED, timestamp: new Date(Date.now() - 86400000 * 1) },
      { status: OrderStatus.ASSEMBLY, timestamp: new Date(Date.now() - 3600000 * 5) }, // 5 hours ago
    ]
  }
];


// --- MOCK API FUNCTIONS ---

// Simulate network delay
const delay = (ms: number) => new Promise(res => setTimeout(res, ms));

export const api = {
  checkCredentials: async (username: string, password_mock: string): Promise<{ success: boolean }> => {
    await delay(500);
    const user = users.find(u => u.username.toLowerCase() === username.toLowerCase() && u.password === password_mock);
    return { success: !!user };
  },

  login: async (username: string, password_mock: string): Promise<User | null> => {
    await delay(500);
    const user = users.find(u => u.username.toLowerCase() === username.toLowerCase() && u.password === password_mock);
    if (user) {
      // Add a new login history entry
      if (!user.loginHistory) {
        user.loginHistory = [];
      }
      user.loginHistory.push({
        timestamp: new Date(),
        sourceIp: `1${Math.floor(Math.random() * 90) + 10}.${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 254) + 1}`
      });
      
      // Ensure user has up-to-date permissions from the dynamic source
      const userWithPermissions = { ...user, permissions: rolePermissions[user.role] || [] };

      // Omit password from the user object returned to the client session
      const { password, ...userToReturn } = userWithPermissions;
      return JSON.parse(JSON.stringify(userToReturn)); // Return deep copy to avoid mutation issues
    }
    return null;
  },

  fetchUsers: async (): Promise<User[]> => {
    await delay(200);
    // For the admin panel, we return the full user object including the password and history
    // Ensure permissions are up-to-date before returning
    const syncedUsers = users.map(u => ({ ...u, permissions: rolePermissions[u.role] || [] }));
    return JSON.parse(JSON.stringify(syncedUsers));
  },

  addUser: async (userData: Omit<User, 'id'>, currentUser: User): Promise<{ success: boolean; message: string; user?: User }> => {
    await delay(300);
    if (currentUser.role !== Role.ADMIN && currentUser.role !== Role.ADMINISTRATOR) {
        return { success: false, message: 'Permission denied. Administrative access required.' };
    }
    if (users.some(u => u.username.toLowerCase() === userData.username.toLowerCase())) {
        return { success: false, message: 'Username already exists.' };
    }
    const newUser: User = { 
        ...userData, 
        id: crypto.randomUUID(), 
        loginHistory: [],
        permissions: rolePermissions[userData.role] || [] // Assign dynamic permissions
    };
    users.push(newUser);
    return { success: true, message: 'User added successfully.', user: newUser };
  },

  updateUser: async (updatedUser: User, currentUser: User): Promise<{ success: boolean; message: string }> => {
    await delay(300);
    if (currentUser.role !== Role.ADMIN && currentUser.role !== Role.ADMINISTRATOR) {
        return { success: false, message: 'Permission denied. Administrative access required.' };
    }
    const index = users.findIndex(u => u.id === updatedUser.id);
    if (index === -1) {
        return { success: false, message: 'User not found.' };
    }
    if (users.some(u => u.id !== updatedUser.id && u.username.toLowerCase() === updatedUser.username.toLowerCase())) {
        return { success: false, message: 'Username already exists.' };
    }
    
    // Ensure the updated user object has correct permissions for its role
    const permissions = rolePermissions[updatedUser.role] || [];
    users[index] = { ...users[index], ...updatedUser, permissions };

    return { success: true, message: 'User updated successfully.' };
  },
  
  fetchRolePermissions: async (): Promise<Record<Role, Permission[]>> => {
    await delay(200);
    return JSON.parse(JSON.stringify(rolePermissions));
  },

  updateRolePermissions: async (role: Role, permissions: Permission[]): Promise<{ success: boolean; message: string }> => {
    await delay(300);
    if (role === Role.ADMIN || role === Role.ADMINISTRATOR) {
      return { success: false, message: 'Cannot edit permissions for administrator roles.' };
    }

    rolePermissions[role] = permissions;
    localStorage.setItem('role_permissions', JSON.stringify(rolePermissions));

    // Update permissions for all existing users with this role
    users = users.map(user => {
      if (user.role === role) {
        return { ...user, permissions };
      }
      return user;
    });

    return { success: true, message: `Permissions for ${role} updated.` };
  },

  deleteUser: async (userId: string, currentUser: User): Promise<{ success: boolean; message: string }> => {
    await delay(400);
    if (currentUser.role !== Role.ADMIN && currentUser.role !== Role.ADMINISTRATOR) {
        return { success: false, message: 'Permission denied. Administrative access required.' };
    }
    if (currentUser.id === userId) {
        return { success: false, message: 'Error: You cannot delete your own account.' };
    }
    const index = users.findIndex(u => u.id === userId);
    if (index === -1) {
      return { success: false, message: 'User not found.' };
    }
    users.splice(index, 1);
    return { success: true, message: 'User deleted successfully.' };
  },
  
  requestPasswordReset: async (username: string): Promise<{ success: boolean; message: string; token?: string }> => {
    await delay(500);
    const user = users.find(u => u.username.toLowerCase() === username.toLowerCase());
    if (user) {
      const token = generateUniqueId(32);
      user.resetToken = token;
      // In a real app, you would email this link. For this mock, we'll log it for the developer.
      console.log(`Password reset requested for ${username}.`);
      console.log(`RESET URL: ${window.location.origin}${window.location.pathname}#/login?token=${token}`);
    }
    // Return the same message whether user exists or not to prevent username enumeration.
    return { success: true, message: 'If an account with that username exists, reset instructions have been dispatched.' };
  },

  resetPassword: async (token: string, newPassword: string): Promise<{ success: boolean; message: string }> => {
    await delay(500);
    const user = users.find(u => u.resetToken === token);
    if (user) {
      user.password = newPassword;
      user.resetToken = undefined; // Invalidate the token after use
      return { success: true, message: 'Password has been successfully reset.' };
    }
    return { success: false, message: 'Invalid or expired password reset token.' };
  },

  fetchInventory: async (): Promise<StockItem[]> => {
    await delay(300);
    return JSON.parse(JSON.stringify(inventory)); // Deep copy to prevent mutation
  },

  fetchLogs: async (): Promise<LogEntry[]> => {
    await delay(300);
    return [...logs].sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  },

  addStock: async (itemsToAdd: { name: string, category: any, quantity: number, dafoxName?: string, image?: string }[], user: User): Promise<{success: boolean; message: string}> => {
    await delay(400);
    const newLogItems: LogEntry['items'] = [];

    itemsToAdd.forEach(item => {
        let stockItem = inventory.find(i => i.name === item.name);
        if (!stockItem) {
            stockItem = {
                name: item.name,
                quantity: 0,
                category: item.category,
                image: item.image || ITEM_IMAGES[item.name] || ITEM_IMAGES.default,
                instances: [],
                lowStockThreshold: 5, // Default for new items
            };
            inventory.push(stockItem);
        } else {
            // If an image is passed with an existing item, update the main image for that stock item.
            if (item.image) {
                stockItem.image = item.image;
            }
        }

        for (let i = 0; i < item.quantity; i++) {
            const serial = item.name === 'Dafoxtech Eloading Board' ? item.dafoxName || `DAFOX-${generateBarcode().substring(0,6)}` : generateSerialNumber();
            const barcode = generateBarcode();
            stockItem.instances.push({
                id: crypto.randomUUID(),
                name: item.name,
                serial,
                barcode,
                category: item.category,
                image: stockItem.image, // Use the potentially updated image
            });
            newLogItems.push({ name: item.name, serial, barcode, quantity: 1 });
        }
        stockItem.quantity += item.quantity;
    });

    logs.push({
        id: crypto.randomUUID(),
        timestamp: new Date(),
        user: user.username,
        type: LogType.IN,
        details: `Added ${itemsToAdd.map(i => `${i.quantity} x ${i.name}`).join(', ')}`,
        items: newLogItems,
    });

    return { success: true, message: "Stock added to inventory." };
  },
  
  updateLowStockThreshold: async (itemName: string, threshold: number): Promise<{ success: boolean; message: string }> => {
    await delay(200);
    const item = inventory.find(i => i.name === itemName);
    if (item) {
        item.lowStockThreshold = threshold;
        return { success: true, message: `Threshold for ${itemName} updated to ${threshold}.` };
    }
    return { success: false, message: `Item ${itemName} not found.` };
  },

  removeStock: async (itemsToRemove: { name: string, quantity: number }[], user: User, reason: string): Promise<{success: boolean, message: string}> => {
    await delay(400);

    // First, check if there's enough stock
    for (const item of itemsToRemove) {
        const stockItem = inventory.find(i => i.name === item.name);
        if (!stockItem || stockItem.quantity < item.quantity) {
            return { success: false, message: `Not enough stock for ${item.name}. Available: ${stockItem?.quantity || 0}, Requested: ${item.quantity}` };
        }
    }

    const removedLogItems: LogEntry['items'] = [];
    // If checks pass, proceed with removal
    itemsToRemove.forEach(item => {
        const stockItem = inventory.find(i => i.name === item.name)!;
        const removedInstances = stockItem.instances.splice(0, item.quantity);
        stockItem.quantity -= item.quantity;

        removedInstances.forEach(inst => {
            removedLogItems.push({ name: inst.name, serial: inst.serial, barcode: inst.barcode, quantity: 1 });
        });
    });

     logs.push({
        id: crypto.randomUUID(),
        timestamp: new Date(),
        user: user.username,
        type: LogType.OUT,
        details: `Stock-out for ${reason}: ${itemsToRemove.map(i => `${i.quantity} x ${i.name}`).join(', ')}`,
        items: removedLogItems,
    });


    return { success: true, message: "Stock removed successfully." };
  },
  
  fetchSystemStatus: async (): Promise<string> => {
    await delay(150);
    return systemStatusMessage;
  },

  updateSystemStatus: async (newMessage: string, currentUser: User): Promise<{ success: boolean; message: string }> => {
    await delay(250);
    if (currentUser.role !== Role.ADMIN && currentUser.role !== Role.ADMINISTRATOR) {
        return { success: false, message: 'Permission denied. Administrative access required.' };
    }
    if (!newMessage.trim()) {
        return { success: false, message: 'Status message cannot be empty.' };
    }
    systemStatusMessage = newMessage;
    return { success: true, message: 'System status updated successfully.' };
  },

  // --- Order Management API ---
  fetchOrders: async (): Promise<Order[]> => {
    await delay(300);
    return JSON.parse(JSON.stringify(orders.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())));
  },

  createOrder: async (orderDetails: { customerName: string; packageToOrder: { name: string, components: { name: string, quantity: number }[] }; downpayment?: number }, user: User): Promise<{ success: boolean; message: string; order?: Order }> => {
    await delay(500);
    
    const { customerName, packageToOrder, downpayment } = orderDetails;

    // First, check if there's enough stock for the package
    for (const component of packageToOrder.components) {
        const stockItem = inventory.find(i => i.name === component.name);
        if (!stockItem || stockItem.quantity < component.quantity) {
            return { success: false, message: `Insufficient stock for ${component.name}. Cannot create order.` };
        }
    }

    // If stock is available, proceed to remove stock
    const reason = `Order for ${customerName} (Package: ${packageToOrder.name})`;
    const stockRemovalResult = await api.removeStock(packageToOrder.components, user, reason);
    if (!stockRemovalResult.success) {
      return { success: false, message: `Stock removal failed: ${stockRemovalResult.message}` };
    }

    // Now create the order
    const now = new Date();
    const newOrder: Order = {
        id: crypto.randomUUID(),
        orderNumber: `ORD-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${generateUniqueId(4)}`,
        customerName,
        items: packageToOrder.components,
        status: OrderStatus.PLACED,
        createdAt: now,
        downpayment: downpayment && !isNaN(downpayment) ? downpayment : undefined,
        statusHistory: [{ status: OrderStatus.PLACED, timestamp: now, notes: 'Order created successfully.' }]
    };
    orders.unshift(newOrder); // Add to beginning of array
    return { success: true, message: 'Order created successfully.', order: newOrder };
  },
  
  updateOrderStatus: async (orderId: string, newStatus: OrderStatus, notes: string, currentUser: User): Promise<{ success: boolean; message: string }> => {
    await delay(300);
     if (![Role.ADMIN, Role.ADMINISTRATOR, Role.MANAGER].includes(currentUser.role)) {
        return { success: false, message: 'Permission denied to update order status.' };
    }
    const order = orders.find(o => o.id === orderId);
    if (!order) {
        return { success: false, message: 'Order not found.' };
    }
    if (order.status === OrderStatus.CANCELLED || order.status === OrderStatus.RECEIVED) {
        return { success: false, message: 'Cannot update a completed or cancelled order.' };
    }
    order.status = newStatus;
    order.statusHistory.push({ status: newStatus, timestamp: new Date(), notes });
    return { success: true, message: `Order status updated to ${newStatus}.` };
  },

  cancelOrder: async (orderId: string, cancellationDetails: { notes: string; downpaymentReturned: number }, currentUser: User): Promise<{ success: boolean; message: string }> => {
    await delay(400);

    if (![Role.ADMIN, Role.ADMINISTRATOR, Role.MANAGER].includes(currentUser.role)) {
        return { success: false, message: 'Permission denied to cancel orders.' };
    }

    const order = orders.find(o => o.id === orderId);
    if (!order) {
        return { success: false, message: 'Order not found.' };
    }

    if ([OrderStatus.SHIPPING, OrderStatus.ARRIVED_AT_BRANCH, OrderStatus.RECEIVED, OrderStatus.CANCELLED].includes(order.status)) {
        return { success: false, message: `Cannot cancel order in its current status (${order.status}).` };
    }

    // Return items to stock
    const itemsToReturn = order.items.map(item => {
        const stockItem = inventory.find(i => i.name === item.name);
        return {
            name: item.name,
            category: stockItem?.category || 'Others', // Best guess for category
            quantity: item.quantity,
        };
    });
    
    const addStockResult = await api.addStock(itemsToReturn, currentUser);
    
    if (!addStockResult.success) {
        return { success: false, message: `Failed to return items to stock: ${addStockResult.message}. Order not cancelled.` };
    }

    const { notes, downpaymentReturned } = cancellationDetails;
    let historyNote = `Order cancelled by ${currentUser.username}. Items returned to inventory.`;
    if (downpaymentReturned > 0) {
      historyNote += ` ₱${downpaymentReturned} downpayment returned.`;
    }
    if (notes) {
      historyNote += ` Notes: ${notes}`;
    }

    // Update order status
    order.status = OrderStatus.CANCELLED;
    order.statusHistory.push({
        status: OrderStatus.CANCELLED,
        timestamp: new Date(),
        notes: historyNote
    });
    
    let logDetails = `Order ${order.orderNumber} cancelled. Items returned to inventory.`;
    if (downpaymentReturned > 0) {
      logDetails += ` Downpayment of ₱${downpaymentReturned} processed for return.`;
    }
    if (notes) {
      logDetails += ` Reason: ${notes}`;
    }

    logs.push({
        id: crypto.randomUUID(),
        timestamp: new Date(),
        user: currentUser.username,
        type: LogType.ADJUST,
        details: logDetails,
        items: order.items.map(i => ({ name: i.name, quantity: i.quantity })),
    });

    return { success: true, message: `Order ${order.orderNumber} has been successfully cancelled.` };
  },
};