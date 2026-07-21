// hooks/useGlobalHaptics.ts
import { useEffect } from 'react';
import { triggerClickHaptic } from '../utils/haptics';
import { useSettings } from './useSettings';

export const useGlobalHaptics = (): void => {
  const { settings } = useSettings();

  useEffect(() => {
    const handleGlobalClick = (event: MouseEvent) => {
     
      const isHapticsEnabled = settings.general?.hapticsEnabled ?? true;
      if (!isHapticsEnabled) return;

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
  }, [settings.general?.hapticsEnabled]);
};