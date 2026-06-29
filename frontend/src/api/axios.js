import axios from 'axios';

const API = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 10000,
});

API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (data) => API.post('/auth/register', data),
  login: (data) => API.post('/auth/login', data),
  superAdminLogin: (data) => API.post('/auth/superadmin-login', data),
  getMe: () => API.get('/auth/me'),
  updateProfile: (data) => API.put('/auth/profile', data),
  changePassword: (data) => API.put('/auth/change-password', data),
  setup2FA: () => API.post('/auth/2fa/setup'),
  verify2FA: (data) => API.post('/auth/2fa/verify', data),
  disable2FA: () => API.post('/auth/2fa/disable'),
};

export const tenantAPI = {
  getMyTenant: () => API.get('/tenants/my-tenant'),
  updateTenant: (data) => API.put('/tenants/my-tenant', data),
  checkSubdomain: (subdomain) => API.get(`/tenants/check-subdomain/${subdomain}`),
  getAll: (params) => API.get('/tenants', { params }),
  createTenant: (data) => API.post('/tenants', data),
  getTenant: (id) => API.get(`/tenants/${id}`),
  adminUpdateTenant: (id, data) => API.put(`/tenants/${id}`, data),
  suspendTenant: (id) => API.put(`/tenants/${id}/suspend`),
  activateTenant: (id) => API.put(`/tenants/${id}/activate`),
  deleteTenant: (id) => API.delete(`/tenants/${id}`),
  getAnalytics: () => API.get('/tenants/analytics'),
};

export const menuAPI = {
  getCategories: (params) => API.get('/menu/categories', { params }),
  createCategory: (data) => API.post('/menu/categories', data),
  updateCategory: (id, data) => API.put(`/menu/categories/${id}`, data),
  deleteCategory: (id) => API.delete(`/menu/categories/${id}`),
  getItems: (params) => API.get('/menu/items', { params }),
  createItem: (data) => API.post('/menu/items', data),
  updateItem: (id, data) => API.put(`/menu/items/${id}`, data),
  deleteItem: (id) => API.delete(`/menu/items/${id}`),
  toggleItem: (id) => API.put(`/menu/items/${id}/toggle`),
  bulkUpdate: (data) => API.post('/menu/items/bulk-update', data),
};

export const orderAPI = {
  getOrders: (params) => API.get('/orders', { params }),
  createOrder: (data) => API.post('/orders', data),
  getOrder: (id) => API.get(`/orders/${id}`),
  updateStatus: (id, data) => API.put(`/orders/${id}/status`, data),
  addPayment: (id, data) => API.post(`/orders/${id}/payments`, data),
  holdOrder: (id) => API.put(`/orders/${id}/hold`),
  voidOrder: (id, data) => API.put(`/orders/${id}/void`, data),
  removeItem: (id, itemId) => API.put(`/orders/${id}/items/${itemId}`),
  decrementItem: (id, itemId) => API.put(`/orders/${id}/items/${itemId}?decrement=true`),
  addItem: (id, data) => API.post(`/orders/${id}/items`, data),
  refundOrder: (id, data) => API.put(`/orders/${id}/refund`, data),
  getTodayOrders: () => API.get('/orders/today'),
  syncOffline: (data) => API.post('/orders/sync-offline', data),
};

export const tableAPI = {
  getTables: (params) => API.get('/tables', { params }),
  createTable: (data) => API.post('/tables', data),
  updateTable: (id, data) => API.put(`/tables/${id}`, data),
  deleteTable: (id) => API.delete(`/tables/${id}`),
  bulkCreate: (data) => API.post('/tables/bulk', data),
  bulkDelete: (ids) => API.post('/tables/bulk-delete', { ids }),
  mergeTables: (data) => API.post('/tables/merge', data),
  transferTable: (data) => API.post('/tables/transfer', data),
};

export const inventoryAPI = {
  getIngredients: (params) => API.get('/inventory/ingredients', { params }),
  createIngredient: (data) => API.post('/inventory/ingredients', data),
  updateIngredient: (id, data) => API.put(`/inventory/ingredients/${id}`, data),
  adjustStock: (id, data) => API.put(`/inventory/ingredients/${id}/adjust-stock`, data),
  getRecipeMappings: (params) => API.get('/inventory/recipe-mappings', { params }),
  createRecipeMapping: (data) => API.post('/inventory/recipe-mappings', data),
  deleteRecipeMapping: (id) => API.delete(`/inventory/recipe-mappings/${id}`),
  getSuppliers: () => API.get('/inventory/suppliers'),
  createSupplier: (data) => API.post('/inventory/suppliers', data),
  getLowStock: () => API.get('/inventory/low-stock'),
  logWastage: (data) => API.post('/inventory/wastage', data),
  getStockMovements: (params) => API.get('/inventory/stock-movements', { params }),
  getPurchaseOrders: (params) => API.get('/inventory/purchase-orders', { params }),
  createPurchaseOrder: (data) => API.post('/inventory/purchase-orders', data),
  receivePurchaseOrder: (id) => API.put(`/inventory/purchase-orders/${id}/receive`),
};

export const staffAPI = {
  getStaff: (params) => API.get('/staff', { params }),
  createStaff: (data) => API.post('/staff', data),
  updateStaff: (id, data) => API.put(`/staff/${id}`, data),
  deleteStaff: (id) => API.delete(`/staff/${id}`),
  clockInOut: () => API.post('/staff/clock-in-out'),
};

export const customerAPI = {
  getCustomers: (params) => API.get('/customers', { params }),
  createCustomer: (data) => API.post('/customers', data),
  getCustomer: (id) => API.get(`/customers/${id}`),
  updateCustomer: (id, data) => API.put(`/customers/${id}`, data),
  addLoyaltyPoints: (id, data) => API.post(`/customers/${id}/loyalty`, data),
};

export const reportAPI = {
  getDashboard: () => API.get('/reports/dashboard'),
  getSales: (params) => API.get('/reports/sales', { params }),
  getTopItems: (params) => API.get('/reports/top-items', { params }),
  getProfit: (params) => API.get('/reports/profit', { params }),
  getStaffPerformance: (params) => API.get('/reports/staff-performance', { params }),
  getVat: (params) => API.get('/reports/vat', { params }),
  getInventory: () => API.get('/reports/inventory'),
};

export const billingAPI = {
  getPlans: () => API.get('/billing/plans'),
  getPlan: (id) => API.get(`/billing/plans/${id}`),
  getSubscription: () => API.get('/billing/subscription'),
  selectPlan: (data) => API.post('/billing/select-plan', data),
  cancelSubscription: (data) => API.post('/billing/cancel', data),
  generateInvoice: () => API.post('/billing/invoices'),
  getInvoices: () => API.get('/billing/invoices'),
  getAdminBillingStats: () => API.get('/billing/admin/stats'),
};

export const supportAPI = {
  getTickets: (params) => API.get('/support', { params }),
  createTicket: (data) => API.post('/support', data),
  getTicket: (id) => API.get(`/support/${id}`),
  addMessage: (id, data) => API.post(`/support/${id}/messages`, data),
  updateTicketStatus: (id, data) => API.put(`/support/${id}/status`, data),
};

export const settingsAPI = {
  getSettings: () => API.get('/settings'),
  updateSettings: (data) => API.put('/settings', data),
  getPrivacy: () => API.get('/settings/privacy'),
  getNotifications: () => API.get('/settings/notifications'),
  updateNotifications: (data) => API.put('/settings/notifications', data),
  getAuditLogs: (params) => API.get('/settings/audit-logs', { params }),
};

export const branchAPI = {
  getBranches: () => API.get('/branches'),
  createBranch: (data) => API.post('/branches', data),
  updateBranch: (id, data) => API.put(`/branches/${id}`, data),
  deleteBranch: (id) => API.delete(`/branches/${id}`),
};

export const systemAPI = {
  getHealth: () => API.get('/system/health'),
  getStatus: () => API.get('/system/status'),
};

export const leadAPI = {
  create: (data) => API.post('/leads', data),
};

export default API;
