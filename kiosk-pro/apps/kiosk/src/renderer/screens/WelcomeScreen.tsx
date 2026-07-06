import { motion } from 'framer-motion';
import { Button } from '@kiosk-pro/design-system';

interface WelcomeScreenProps {
  onFaceAuth: () => void;
  onGuest: () => void;
}

export function WelcomeScreen({ onFaceAuth, onGuest }: WelcomeScreenProps) {
  return (
    <motion.div
      key="welcome"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="flex h-full w-full flex-col items-center justify-center gap-8 bg-white p-8"
    >
      <h1 className="text-4xl font-bold text-secondary-900 text-center">
        Welcome
      </h1>

      <p className="text-lg text-secondary-500 text-center max-w-md">
        Sign in for faster checkout and balance tracking, or continue as guest.
      </p>

      <div className="flex flex-col gap-4 w-full max-w-sm">
        <Button
          size="kiosk-lg"
          variant="primary"
          onClick={onFaceAuth}
          className="w-full"
        >
          <span className="mr-3 text-2xl">😊</span>
          Sign in with Face
        </Button>

        <Button
          size="kiosk-lg"
          variant="outline"
          onClick={onGuest}
          className="w-full"
        >
          Continue as Guest
        </Button>
      </div>
    </motion.div>
  );
}
