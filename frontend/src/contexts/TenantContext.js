import React, { createContext, useState, useContext, useEffect } from 'react';
import { tenantAPI } from '../api/axios';
import { useAuth } from './AuthContext';

const TenantContext = createContext();

export const useTenant = () => useContext(TenantContext);

export const TenantProvider = ({ children }) => {
  const { user } = useAuth();
  const [tenant, setTenant] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user && user.tenant && user.role !== 'superadmin') {
      loadTenant();
    } else {
      setLoading(false);
    }
  }, [user]);

  const loadTenant = async () => {
    try {
      const res = await tenantAPI.getMyTenant();
      setTenant(res.data.data);
    } catch (err) {
      console.error('Failed to load tenant', err);
    } finally {
      setLoading(false);
    }
  };

  const updateTenant = async (data) => {
    const res = await tenantAPI.updateTenant(data);
    setTenant(res.data.data);
    return res.data;
  };

  return (
    <TenantContext.Provider value={{ tenant, loading, updateTenant, loadTenant }}>
      {children}
    </TenantContext.Provider>
  );
};
