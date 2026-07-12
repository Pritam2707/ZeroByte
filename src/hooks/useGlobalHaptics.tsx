// hooks/useGlobalHaptics.ts
import { useEffect } from 'react';
import { triggerClickHaptic } from '../utils/haptics';

export const useGlobalHaptics = (): void => {
  useEffect(() => {
    const handleGlobalClick = (event: MouseEvent) => {
      const target = (event.target as Element).closest(
        'button, a, [role="button"], input[type="submit"]'
      );
      
      if (target instanceof HTMLElement) {
        const isDisabled = target.hasAttribute('disabled') || target.getAttribute('aria-disabled') === 'true';
        
        if (!isDisabled) {
          triggerClickHaptic();
        }
      }
    };

    // Listen to the capture phase
    document.addEventListener('click', handleGlobalClick, true);

    return () => {
      document.removeEventListener('click', handleGlobalClick, true);
    };
  }, []);
};