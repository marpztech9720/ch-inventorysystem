import { Role, Package, Permission } from './types';
import { ArchiveBoxIcon, ArrowDownOnSquareIcon, ArrowUpOnSquareIcon, ChartBarIcon, DocumentTextIcon, HomeIcon, QuestionMarkCircleIcon, ShoppingCartIcon, UserGroupIcon, TruckIcon, AdjustmentsHorizontalIcon, CurrencyDollarIcon } from './components/ui/Icon';

export const ROLES: Role[] = [
    Role.ADMIN, Role.ADMINISTRATOR, Role.MANAGER, Role.HR, Role.SALES_STAFF, Role.SALES_HEAD, 
    Role.TECHNICAL_HEAD, Role.TECHNICAL_STAFF, Role.BUILDER_1, Role.BUILDER_2
];

const ALL_VIEW_PERMISSIONS = [
  Permission.VIEW_DASHBOARD,
  Permission.VIEW_INVENTORY,
  Permission.VIEW_CHARTS,
];

export const DEFAULT_ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  [Role.ADMIN]: Object.values(Permission), // Grant all permissions to the Admin role
  [Role.ADMINISTRATOR]: Object.values(Permission), // Grant all permissions to the Administrator role
  [Role.MANAGER]: [
    ...ALL_VIEW_PERMISSIONS,
    Permission.VIEW_LOGS,
    Permission.MANAGE_USERS,
    Permission.SUBMIT_FORMS,
    Permission.VIEW_INVENTORY_DETAILS,
    Permission.EDIT_STOCK_THRESHOLDS,
    Permission.EXPORT_INVENTORY,
    Permission.MANAGE_ORDERS,
    Permission.VIEW_SALES_TRACKER,
  ],
  [Role.HR]: [
    ...ALL_VIEW_PERMISSIONS,
  ],
  [Role.SALES_STAFF]: [
    ...ALL_VIEW_PERMISSIONS,
    Permission.SUBMIT_FORMS,
    Permission.MANAGE_ORDERS,
    Permission.VIEW_SALES_TRACKER,
  ],
  [Role.SALES_HEAD]: [
    ...ALL_VIEW_PERMISSIONS,
    Permission.SUBMIT_FORMS,
    Permission.MANAGE_ORDERS,
    Permission.VIEW_SALES_TRACKER,
  ],
  [Role.TECHNICAL_HEAD]: [
    ...ALL_VIEW_PERMISSIONS,
    Permission.SUBMIT_FORMS,
  ],
  [Role.TECHNICAL_STAFF]: [
    ...ALL_VIEW_PERMISSIONS,
    Permission.SUBMIT_FORMS,
  ],
  [Role.BUILDER_1]: [
    ...ALL_VIEW_PERMISSIONS,
    Permission.PERFORM_STOCK_IN,
    Permission.PERFORM_STOCK_OUT,
  ],
  [Role.BUILDER_2]: [
    ...ALL_VIEW_PERMISSIONS,
    Permission.PERFORM_STOCK_IN,
    Permission.PERFORM_STOCK_OUT,
  ],
};

export const ALL_PERMISSIONS: { category: string; permissions: Permission[] }[] = [
    {
        category: 'Core Views',
        permissions: [Permission.VIEW_DASHBOARD, Permission.VIEW_INVENTORY, Permission.VIEW_LOGS, Permission.VIEW_CHARTS],
    },
    {
        category: 'Inventory Actions',
        permissions: [Permission.PERFORM_STOCK_IN, Permission.PERFORM_STOCK_OUT, Permission.EDIT_STOCK_THRESHOLDS, Permission.EXPORT_INVENTORY, Permission.VIEW_INVENTORY_DETAILS],
    },
    {
        category: 'Sales & Order Management',
        permissions: [Permission.MANAGE_ORDERS, Permission.VIEW_SALES_TRACKER],
    },
    {
        category: 'Administrative',
        permissions: [Permission.MANAGE_USERS, Permission.SUBMIT_FORMS],
    }
];


export const ITEM_LIST = [
  'Dafoxtech Eloading Board', 'Tablet', 'Bill Acceptor', 'Coin slot', 'Power Supply',
  'Thermal Printer', 'Buck Converter', 'Outlet', 'Plug', 'SD Card', 'OPI 1 Board', 'Comfast Ew71', 'Module Esp32 Board'
];

export const ACCESSORIES_LIST = [
  'Lan Cable 2 Pcs', '2 meters Flat Chord', '10M Tablet Bracket', 'Printer Bracket',
  'CCTV', 'Gcash Led', 'Alarm Lock', 'Thermal Paper', 'Tarpaulin', 'Cage',
  'P1 Box', 'P2 Box', 'P3 Box', 'P4 Box',
  'P1 Sticker', 'P2 Sticker', 'P3 Sticker', 'P4 Sticker'
];

export const OTHERS_LIST = [
  'Band Paper', 'Packaging Tape', 'Marker Pen'
];

export const ALL_ITEMS = [...ITEM_LIST, ...ACCESSORIES_LIST, ...OTHERS_LIST];

export const ITEM_IMAGES: Record<string, string> = {
    'Dafoxtech Eloading Board': 'https://picsum.photos/seed/eloading/200',
    'Tablet': 'https://picsum.photos/seed/tablet/200',
    'Bill Acceptor': 'https://picsum.photos/seed/billacceptor/200',
    'Coin slot': 'https://picsum.photos/seed/coinslot/200',
    'Power Supply': 'https://picsum.photos/seed/powersupply/200',
    'Thermal Printer': 'https://picsum.photos/seed/printer/200',
    'Module Esp32 Board': 'https://picsum.photos/seed/esp32/200',
     default: 'https://picsum.photos/seed/default/200',
};


export const PACKAGES: Package[] = [
    {
        name: 'Package 1',
        components: [
            { name: 'Tablet', quantity: 1 },
            { name: 'Dafoxtech Eloading Board', quantity: 1 },
            { name: 'Bill Acceptor', quantity: 1 },
            { name: 'Coin slot', quantity: 1 },
            { name: 'Power Supply', quantity: 1 },
            { name: 'Thermal Printer', quantity: 1 },
            { name: 'Buck Converter', quantity: 1 },
            { name: 'Outlet', quantity: 1 },
            { name: 'Plug', quantity: 1 },
            { name: '2 meters Flat Chord', quantity: 1 },
            { name: 'P1 Box', quantity: 1 },
            { name: 'P1 Sticker', quantity: 1 },
            { name: 'Printer Bracket', quantity: 1 },
            { name: '10M Tablet Bracket', quantity: 1 },
            { name: 'Gcash Led', quantity: 1 },
            { name: 'Tarpaulin', quantity: 1 },
            { name: 'Alarm Lock', quantity: 1 },
            { name: 'Thermal Paper', quantity: 5 },
        ]
    },
    {
        name: 'Package 2',
        components: [
            { name: 'Tablet', quantity: 1 },
            { name: 'Dafoxtech Eloading Board', quantity: 1 },
            { name: 'Bill Acceptor', quantity: 1 },
            { name: 'Coin slot', quantity: 1 },
            { name: 'Power Supply', quantity: 1 },
            { name: 'Thermal Printer', quantity: 1 },
            { name: 'Buck Converter', quantity: 1 },
            { name: 'Outlet', quantity: 1 },
            { name: 'Plug', quantity: 1 },
            { name: '2 meters Flat Chord', quantity: 1 },
            { name: 'P2 Box', quantity: 1 },
            { name: 'P2 Sticker', quantity: 1 },
            { name: 'Printer Bracket', quantity: 1 },
            { name: '10M Tablet Bracket', quantity: 1 },
            { name: 'Gcash Led', quantity: 1 },
            { name: 'Tarpaulin', quantity: 1 },
            { name: 'Alarm Lock', quantity: 1 },
            { name: 'Thermal Paper', quantity: 5 },
        ]
    },
    {
        name: 'Package 3',
        components: [
            { name: 'Tablet', quantity: 1 },
            { name: 'Dafoxtech Eloading Board', quantity: 1 },
            { name: 'Bill Acceptor', quantity: 1 },
            { name: 'Coin slot', quantity: 2 },
            { name: 'Power Supply', quantity: 2 },
            { name: 'Thermal Printer', quantity: 1 },
            { name: 'Buck Converter', quantity: 2 },
            { name: 'Outlet', quantity: 1 },
            { name: 'Plug', quantity: 1 },
            { name: '2 meters Flat Chord', quantity: 1 },
            { name: 'SD Card', quantity: 1 },
            { name: 'OPI 1 Board', quantity: 1 },
            { name: 'Comfast Ew71', quantity: 1 },
            { name: 'Lan Cable 2 Pcs', quantity: 1 }, // Note: Assuming "2pcs" is part of the name
            { name: 'P3 Box', quantity: 1 },
            { name: 'P3 Sticker', quantity: 1 },
            { name: 'Printer Bracket', quantity: 1 },
            { name: '10M Tablet Bracket', quantity: 1 },
            { name: 'Gcash Led', quantity: 1 },
            { name: 'Tarpaulin', quantity: 1 },
            { name: 'Thermal Paper', quantity: 5 },
        ]
    },
    {
        name: 'Package 4',
        components: [
            { name: 'Tablet', quantity: 1 },
            { name: 'Dafoxtech Eloading Board', quantity: 1 },
            { name: 'Bill Acceptor', quantity: 1 },
            { name: 'Coin slot', quantity: 2 },
            { name: 'Power Supply', quantity: 2 },
            { name: 'Thermal Printer', quantity: 1 },
            { name: 'Buck Converter', quantity: 2 },
            { name: 'Outlet', quantity: 1 },
            { name: 'Plug', quantity: 1 },
            { name: '2 meters Flat Chord', quantity: 1 },
            { name: 'SD Card', quantity: 1 },
            { name: 'OPI 1 Board', quantity: 1 },
            { name: 'Comfast Ew71', quantity: 1 },
            { name: 'Lan Cable 2 Pcs', quantity: 1 },
            { name: 'P4 Box', quantity: 1 },
            { name: 'P4 Sticker', quantity: 1 },
            { name: 'Printer Bracket', quantity: 1 },
            { name: '10M Tablet Bracket', quantity: 1 },
            { name: 'Gcash Led', quantity: 1 },
            { name: 'Tarpaulin', quantity: 1 },
            { name: 'Alarm Lock', quantity: 1 },
            { name: 'Thermal Paper', quantity: 5 },
        ]
    }
];

interface NavLink {
    path: string;
    label: string;
    icon: (props: React.ComponentProps<'svg'>) => JSX.Element;
}

interface NavLinkWithPermission extends NavLink {
    permission: Permission;
}

export const ALL_NAV_LINKS: NavLinkWithPermission[] = [
    { path: '/dashboard', label: 'Dashboard', icon: HomeIcon, permission: Permission.VIEW_DASHBOARD },
    { path: '/stock-in', label: 'Stock-In', icon: ArrowDownOnSquareIcon, permission: Permission.PERFORM_STOCK_IN },
    { path: '/stock-out', label: 'Stock-Out', icon: ArrowUpOnSquareIcon, permission: Permission.PERFORM_STOCK_OUT },
    { path: '/inventory', label: 'Live Inventory', icon: ArchiveBoxIcon, permission: Permission.VIEW_INVENTORY },
    { path: '/orders', label: 'Order Tracker', icon: TruckIcon, permission: Permission.MANAGE_ORDERS },
    { path: '/sales', label: 'Sales Tracker', icon: CurrencyDollarIcon, permission: Permission.VIEW_SALES_TRACKER },
    { path: '/logs', label: 'Logs', icon: DocumentTextIcon, permission: Permission.VIEW_LOGS },
    { path: '/charts', label: 'Charts', icon: ChartBarIcon, permission: Permission.VIEW_CHARTS },
    { path: '/user-management', label: 'User Management', icon: UserGroupIcon, permission: Permission.MANAGE_USERS },
    { path: '/technical-issue', label: 'Technical Issue', icon: QuestionMarkCircleIcon, permission: Permission.SUBMIT_FORMS },
    { path: '/package-sold', label: 'Package Sold', icon: ShoppingCartIcon, permission: Permission.SUBMIT_FORMS },
];