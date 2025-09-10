export enum Role {
  ADMIN = 'Admin',
  ADMINISTRATOR = 'Administrator',
  MANAGER = 'Manager',
  HR = 'Hr',
  SALES_STAFF = 'Sales Staff',
  SALES_HEAD = 'Sales Head',
  TECHNICAL_HEAD = 'Technical Head',
  TECHNICAL_STAFF = 'Technical Staff',
  BUILDER_1 = 'Builder 1',
  BUILDER_2 = 'Builder 2',
}

export enum Permission {
  VIEW_DASHBOARD = 'View Dashboard',
  VIEW_INVENTORY = 'View Live Inventory',
  VIEW_LOGS = 'View Transaction Logs',
  VIEW_CHARTS = 'View Analytics',
  
  PERFORM_STOCK_IN = 'Perform Stock-In',
  PERFORM_STOCK_OUT = 'Perform Stock-Out',
  
  MANAGE_USERS = 'Manage Users & Roles',
  
  SUBMIT_FORMS = 'Submit Admin Forms (Issues, Sales)',

  VIEW_INVENTORY_DETAILS = 'View Detailed Item Serials',
  EDIT_STOCK_THRESHOLDS = 'Edit Stock Thresholds',
  EXPORT_INVENTORY = 'Export Inventory Data',
  MANAGE_ORDERS = 'Manage Orders',
  VIEW_SALES_TRACKER = 'View Sales Tracker',
}


export interface LoginHistoryEntry {
  timestamp: Date;
  sourceIp: string;
}

export interface User {
  id: string;
  username: string;
  role: Role;
  permissions: Permission[];
  profilePicture?: string;
  password?: string;
  resetToken?: string;
  loginHistory?: LoginHistoryEntry[];
}

export interface InventoryItem {
  id: string; // Unique instance ID
  name: string;
  serial: string;
  barcode: string;
  category: 'ItemList' | 'Accessories' | 'Others';
  image: string;
}

export interface StockItem {
  name: string;
  quantity: number;
  category: 'ItemList' | 'Accessories' | 'Others';
  image: string;
  instances: InventoryItem[];
  lowStockThreshold?: number;
}


export interface PackageComponent {
  name: string;
  quantity: number;
}

export interface Package {
  name: string;
  components: PackageComponent[];
}

export enum LogType {
    IN = 'Stock-In',
    OUT = 'Stock-Out',
    ADJUST = 'Adjustment',
    INFO = 'Information'
}

export interface LogEntry {
    id: string;
    timestamp: Date;
    user: string;
    type: LogType;
    details: string;
    items: { name: string; serial?: string; barcode?: string; quantity: number }[];
}

export interface Notification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  message: string;
  read: boolean;
  timestamp: Date;
  link?: string;
}

export enum OrderStatus {
  PLACED = 'Order Placed',
  ASSEMBLY = 'Assembly',
  PACKING = 'Packing',
  SHIPPING = 'Shipping',
  ARRIVED_AT_BRANCH = 'Arrived at Branch',
  RECEIVED = 'Received',
  CANCELLED = 'Cancelled',
}

export interface OrderStatusHistoryEntry {
  status: OrderStatus;
  timestamp: Date;
  notes?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  items: PackageComponent[]; // Re-use from packages
  status: OrderStatus;
  createdAt: Date;
  downpayment?: number;
  statusHistory: OrderStatusHistoryEntry[];
}

export interface Task {
  id: string;
  text: string;
  completed: boolean;
  priority: 'low' | 'medium' | 'high';
}

export interface Sale {
  id: string;
  timestamp: Date;
  customerName: string;
  details: string;
  revenue: number;
  type: 'Direct Sale' | 'Order Completion';
}