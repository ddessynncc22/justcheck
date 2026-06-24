const STORAGE_KEY = 'offline_orders';

export const getQueuedOrders = () => {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); }
  catch { return []; }
};

export const queueOrder = (orderData) => {
  const queue = getQueuedOrders();
  queue.push({ ...orderData, offlineId: `offline-${Date.now()}`, queuedAt: new Date().toISOString() });
  localStorage.setItem(STORAGE_KEY, JSON.stringify(queue));
  return queue.length;
};

export const removeQueuedOrder = (offlineId) => {
  const queue = getQueuedOrders().filter(o => o.offlineId !== offlineId);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(queue));
  return queue;
};

export const clearQueue = () => {
  localStorage.removeItem(STORAGE_KEY);
};
