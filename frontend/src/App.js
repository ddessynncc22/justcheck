import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { TenantProvider } from './contexts/TenantContext';
import { BranchProvider } from './contexts/BranchContext';
import './styles/main.css';

import LandingPage from './pages/Landing/LandingPage';
import LoginPage from './pages/Auth/LoginPage';

import AdminLoginPage from './pages/Auth/AdminLoginPage';
import DashboardPage from './pages/Dashboard/DashboardPage';
import POSPage from './pages/POS/POSPage';
import TablesPage from './pages/Tables/TablesPage';
import OrdersPage from './pages/Orders/OrdersPage';
import MenuPage from './pages/Menu/MenuPage';
import InventoryPage from './pages/Inventory/InventoryPage';
import StaffPage from './pages/Staff/StaffPage';
import CustomersPage from './pages/Customers/CustomersPage';
import ReportsPage from './pages/Reports/ReportsPage';
import SettingsPage from './pages/Settings/SettingsPage';
import AdminDashboard from './pages/Admin/AdminDashboard';
import AdminTenants from './pages/Admin/AdminTenants';
import AdminPlans from './pages/Admin/AdminPlans';
import BillingPage from './pages/Billing/BillingPage';
import SupportPage from './pages/Support/SupportPage';
import BranchesPage from './pages/Branches/BranchesPage';

const PrivateRoute = ({ children, roles }) => {
  const { isAuthenticated, user, loading } = useAuth();
  if (loading) return <div className="app-layout"><main className="main-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}><div className="spinner" /></main></div>;
  if (!isAuthenticated) return <Navigate to="/login" />;
  if (roles && !roles.includes(user?.role)) return <Navigate to="/dashboard" />;
  return children;
};

const PublicRoute = ({ children }) => {
  const { isAuthenticated, user } = useAuth();
  if (isAuthenticated && user.role !== 'superadmin') return <Navigate to="/dashboard" />;
  if (isAuthenticated && user.role === 'superadmin') return <Navigate to="/admin/dashboard" />;
  return children;
};

const AppContent = () => (
  <TenantProvider>
    <BranchProvider>
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
        <Route path="/register" element={<Navigate to="/login" />} />
      <Route path="/admin/login" element={<PublicRoute><AdminLoginPage /></PublicRoute>} />

      <Route path="/dashboard" element={<PrivateRoute roles={['owner','manager','cashier','waiter']}><DashboardPage /></PrivateRoute>} />
      <Route path="/pos" element={<PrivateRoute roles={['owner','manager','cashier']}><POSPage /></PrivateRoute>} />
      <Route path="/tables" element={<PrivateRoute roles={['owner','manager','cashier','waiter']}><TablesPage /></PrivateRoute>} />
      <Route path="/orders" element={<PrivateRoute roles={['owner','manager','cashier','waiter']}><OrdersPage /></PrivateRoute>} />
      <Route path="/menu" element={<PrivateRoute roles={['owner','manager','cashier']}><MenuPage /></PrivateRoute>} />
      <Route path="/inventory" element={<PrivateRoute roles={['owner','manager','cashier']}><InventoryPage /></PrivateRoute>} />
      <Route path="/staff" element={<PrivateRoute roles={['owner','manager']}><StaffPage /></PrivateRoute>} />
      <Route path="/customers" element={<PrivateRoute roles={['owner','manager','cashier']}><CustomersPage /></PrivateRoute>} />
      <Route path="/reports" element={<PrivateRoute roles={['owner','manager','cashier']}><ReportsPage /></PrivateRoute>} />
      <Route path="/billing" element={<PrivateRoute roles={['owner']}><BillingPage /></PrivateRoute>} />
      <Route path="/settings" element={<PrivateRoute roles={['owner','manager']}><SettingsPage /></PrivateRoute>} />
      <Route path="/branches" element={<PrivateRoute roles={['owner','manager']}><BranchesPage /></PrivateRoute>} />
      <Route path="/support" element={<PrivateRoute><SupportPage /></PrivateRoute>} />

      <Route path="/admin/dashboard" element={<PrivateRoute roles={['superadmin']}><AdminDashboard /></PrivateRoute>} />
      <Route path="/admin/tenants" element={<PrivateRoute roles={['superadmin']}><AdminTenants /></PrivateRoute>} />
      <Route path="/admin/plans" element={<PrivateRoute roles={['superadmin']}><AdminPlans /></PrivateRoute>} />

      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
    </BranchProvider>
  </TenantProvider>
);

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
