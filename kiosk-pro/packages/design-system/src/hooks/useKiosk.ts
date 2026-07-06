import { useState, useEffect, useCallback } from 'react';

export type KioskOrientation = 'portrait' | 'landscape';
export type KioskInputMethod = 'touch' | 'mouse' | 'keyboard';
export type KioskLayout = 'stack' | 'grid' | 'list';

export function useKiosk() {
  const [orientation, setOrientation] = useState<KioskOrientation>('portrait');
  const [inputMethod, setInputMethod] = useState<KioskInputMethod>('touch');
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia('(orientation: portrait)');
    setOrientation(mql.matches ? 'portrait' : 'landscape');

    const handler = (e: MediaQueryListEvent) => {
      setOrientation(e.matches ? 'portrait' : 'landscape');
    };
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    const handler = (e: PointerEvent) => {
      if (e.pointerType === 'touch') setInputMethod('touch');
      else if (e.pointerType === 'mouse') setInputMethod('mouse');
    };
    window.addEventListener('pointerdown', handler);
    return () => window.removeEventListener('pointerdown', handler);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  }, []);

  return {
    orientation,
    inputMethod,
    isFullscreen,
    toggleFullscreen,
    isTouchDevice: inputMethod === 'touch',
  };
}
