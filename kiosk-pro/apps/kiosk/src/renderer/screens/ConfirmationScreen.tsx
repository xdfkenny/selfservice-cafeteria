import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@kiosk-pro/design-system';

interface ConfirmationScreenProps {
  orderData: any;
  onNewOrder: () => void;
}

export function ConfirmationScreen({ orderData, onNewOrder }: ConfirmationScreenProps) {
  const [countdown, setCountdown] = useState(60);
  const [receiptPrinted, setReceiptPrinted] = useState(false);

  useEffect(() => {
    if (countdown <= 0) {
      onNewOrder();
      return;
    }
    const timer = setInterval(() => setCountdown((c) => c - 1), 1000);
    return () => clearInterval(timer);
  }, [countdown, onNewOrder]);

  const handlePrintReceipt = () => {
    setReceiptPrinted(true);
  };

  return (
    <motion.div
      key="confirmation"
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0 }}
      className="flex h-full w-full flex-col items-center justify-center bg-white p-8"
    >
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 200, delay: 0.2 }}
        className="mb-8 flex h-32 w-32 items-center justify-center rounded-full bg-success/10"
      >
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2">
          <path d="M20 6L9 17l-5-5" />
        </svg>
      </motion.div>

      <h1 className="text-4xl font-bold text-secondary-900 mb-2">
        Order Confirmed!
      </h1>

      <p className="text-xl text-secondary-500 mb-2">
        Order #{orderData?.orderId || 'N/A'}
      </p>

      <p className="text-secondary-400 mb-8">
        Estimated wait: 5-8 minutes
      </p>

      {/* QR Code placeholder */}
      <div className="mb-8 flex h-48 w-48 items-center justify-center rounded-2xl bg-white border-2 border-secondary-200">
        <div className="grid grid-cols-8 gap-1">
          {Array.from({ length: 64 }).map((_, i) => (
            <div
              key={i}
              className={`h-3 w-3 rounded-sm ${
                Math.random() > 0.5 ? 'bg-secondary-900' : 'bg-white'
              }`}
            />
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3 w-full max-w-sm">
        <Button
          size="kiosk-lg"
          variant="primary"
          onClick={handlePrintReceipt}
          className="w-full"
        >
          {receiptPrinted ? '✅ Receipt Printed' : '🖨️ Print Receipt'}
        </Button>

        <Button
          size="kiosk-lg"
          variant="outline"
          onClick={() => {}}
          className="w-full"
        >
          📧 Email Receipt
        </Button>

        <Button
          size="kiosk-lg"
          variant="secondary"
          onClick={onNewOrder}
          className="w-full"
        >
          Start New Order
        </Button>
      </div>

      <p className="mt-8 text-sm text-secondary-400">
        Auto-resetting in {countdown}s
      </p>
    </motion.div>
  );
}
