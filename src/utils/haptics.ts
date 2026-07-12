// utils/haptics.js
export const triggerClickHaptic = () => {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    navigator.vibrate(50); 
  }
};