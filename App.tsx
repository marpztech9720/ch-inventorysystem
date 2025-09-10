import React, { useMemo } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { InventoryProvider } from './contexts/InventoryContext';
import { ThemeProvider } from './contexts/ThemeContext';
import LoginPage from './components/auth/LoginPage';
import Layout from './components/layout/Layout';
import DashboardPage from './components/dashboard/DashboardPage';
import StockInForm from './components/inventory/StockInForm';
import StockOutForm from './components/inventory/StockOutForm';
import LiveInventoryPage from './components/inventory/LiveInventoryPage';
import LogsPage from './components/logs/LogsPage';
import ChartsPage from './components/dashboard/ChartsPage';
import TechnicalIssueForm from './components/forms/TechnicalIssueForm';
import PackageSoldForm from './components/forms/PackageSoldForm';
import UserManagementPage from './components/users/UserManagementPage';
import OrderTrackerPage from './components/orders/OrderTrackerPage';
import SalesTrackerPage from './components/sales/SalesTrackerPage';
import { Permission } from './types';
import { ALL_NAV_LINKS } from './constants';

const ProtectedRoute: React.FC<{ children: React.ReactNode; requiredPermission: Permission }> = ({ children, requiredPermission }) => {
  const { user, hasPermission } = useAuth();

  const defaultPath = useMemo(() => {
    if (!user) return '/login';
    const userNavLinks = ALL_NAV_LINKS.filter(link => hasPermission(link.permission));
    return userNavLinks[0]?.path || '/dashboard';
  }, [user, hasPermission]);

  if (!user) {
    return <Navigate to="/login" replace />;
  }
  
  if (!hasPermission(requiredPermission)) {
    return <Navigate to={defaultPath} replace />;
  }
  
  return <>{children}</>;
};

const AppRoutes = () => {
    const { isAuthenticated, user, hasPermission } = useAuth();

    const defaultPath = useMemo(() => {
        if (!user) return '/login';
        const userNavLinks = ALL_NAV_LINKS.filter(link => hasPermission(link.permission));
        return userNavLinks[0]?.path || '/dashboard';
    }, [user, hasPermission]);

    if (!isAuthenticated || !user) {
        return (
            <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>
        );
    }

    return (
        <Layout>
            <Routes>
                {/* Common Routes accessible by all authenticated users */}
                <Route path="/dashboard" element={<ProtectedRoute requiredPermission={Permission.VIEW_DASHBOARD}><DashboardPage /></ProtectedRoute>} />
                <Route path="/inventory" element={<ProtectedRoute requiredPermission={Permission.VIEW_INVENTORY}><LiveInventoryPage /></ProtectedRoute>} />
                <Route path="/logs" element={<ProtectedRoute requiredPermission={Permission.VIEW_LOGS}><LogsPage /></ProtectedRoute>} />
                <Route path="/charts" element={<ProtectedRoute requiredPermission={Permission.VIEW_CHARTS}><ChartsPage /></ProtectedRoute>} />
                <Route path="/orders" element={<ProtectedRoute requiredPermission={Permission.MANAGE_ORDERS}><OrderTrackerPage /></ProtectedRoute>} />
                <Route path="/sales" element={<ProtectedRoute requiredPermission={Permission.VIEW_SALES_TRACKER}><SalesTrackerPage /></ProtectedRoute>} />


                {/* Role-Specific Routes */}
                <Route path="/stock-in" element={<ProtectedRoute requiredPermission={Permission.PERFORM_STOCK_IN}><StockInForm /></ProtectedRoute>} />
                <Route path="/stock-out" element={<ProtectedRoute requiredPermission={Permission.PERFORM_STOCK_OUT}><StockOutForm /></ProtectedRoute>} />
                
                {/* Admin-Only Routes */}
                <Route path="/user-management" element={<ProtectedRoute requiredPermission={Permission.MANAGE_USERS}><UserManagementPage /></ProtectedRoute>} />
                <Route path="/technical-issue" element={<ProtectedRoute requiredPermission={Permission.SUBMIT_FORMS}><TechnicalIssueForm /></ProtectedRoute>} />
                <Route path="/package-sold" element={<ProtectedRoute requiredPermission={Permission.SUBMIT_FORMS}><PackageSoldForm /></ProtectedRoute>} />
                
                {/* Redirect any other path to the user's default page */}
                <Route path="*" element={<Navigate to={defaultPath} replace />} />
            </Routes>
        </Layout>
    );
};


const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <InventoryProvider>
          <HashRouter>
            <AppRoutes />
          </HashRouter>
        </InventoryProvider>
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;