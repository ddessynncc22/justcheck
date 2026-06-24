import React, { createContext, useState, useContext, useEffect } from 'react';
import { branchAPI } from '../api/axios';
import { useAuth } from './AuthContext';

const BranchContext = createContext();

export const useBranch = () => useContext(BranchContext);

export const BranchProvider = ({ children }) => {
  const { user } = useAuth();
  const [branches, setBranches] = useState([]);
  const [activeBranch, setActiveBranch] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user && user.role !== 'superadmin') {
      loadBranches();
    } else {
      setLoading(false);
    }
  }, [user]);

  const loadBranches = async () => {
    try {
      const res = await branchAPI.getBranches();
      setBranches(res.data.data);
      if (res.data.data.length > 0) {
        setActiveBranch(res.data.data[0]._id);
      }
    } catch (err) {
      console.error('Failed to load branches', err);
    } finally {
      setLoading(false);
    }
  };

  const switchBranch = (branchId) => {
    setActiveBranch(branchId);
  };

  return (
    <BranchContext.Provider value={{ branches, activeBranch, switchBranch, loading, loadBranches }}>
      {children}
    </BranchContext.Provider>
  );
};
