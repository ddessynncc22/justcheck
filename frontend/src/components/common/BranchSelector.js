import React from 'react';
import { useBranch } from '../../contexts/BranchContext';

const BranchSelector = ({ style }) => {
  const { branches, activeBranch, switchBranch } = useBranch();
  if (branches.length <= 1) return null;
  return (
    <select value={activeBranch || ''} onChange={e => switchBranch(e.target.value)}
      style={{ padding: '6px 12px', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 14, background: 'white', ...style }}>
      {branches.map(b => <option key={b._id} value={b._id}>{b.name}</option>)}
    </select>
  );
};

export default BranchSelector;
