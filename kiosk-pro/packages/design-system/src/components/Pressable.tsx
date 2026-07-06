import { motion, useAnimation } from 'framer-motion';
import { useCallback } from 'react';
import { cn } from '../theme/index';

interface PressableProps {
  children: React.ReactNode;
  onPress: () => void;
  haptic?: 'light' | 'medium' | 'heavy' | 'success' | 'error';
  scale?: number;
  className?: string;
}

export function Pressable({
  children,
  onPress,
  haptic = 'medium',
  scale = 0.96,
  className,
}: PressableProps) {
  const controls = useAnimation();

  const handlePointerDown = useCallback(async () => {
    if ((window as any).electronAPI?.haptic) {
      (window as any).electronAPI.haptic.trigger(haptic);
    }

    await controls.start({
      scale,
      transition: { duration: 0.05, ease: 'easeOut' },
    });
  }, [controls, haptic, scale]);

  const handlePointerUp = useCallback(async () => {
    await controls.start({
      scale: 1,
      transition: {
        type: 'spring',
        stiffness: 400,
        damping: 15,
      },
    });
    onPress();
  }, [controls, onPress]);

  return (
    <motion.div
      animate={controls}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerLeave={() => controls.start({ scale: 1 })}
      className={cn('cursor-pointer touch-none select-none', className)}
      style={{ willChange: 'transform' }}
    >
      {children}
    </motion.div>
  );
}
