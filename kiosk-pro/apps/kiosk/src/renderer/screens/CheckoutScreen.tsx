import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@kiosk-pro/design-system';

interface CheckoutScreenProps {
  onComplete: (data: any) => void;
  onBack: () => void;
}

type PaymentMethod = 'card' | 'cash' | 'face_balance';
type Step = 'select_method' | 'processing' | 'success' | 'error';

export function CheckoutScreen({ onComplete, onBack }: CheckoutScreenProps) {
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod | null>(null);
  const [step, setStep] = useState<Step>('select_method');

  const handlePay = async () => {
    setStep('processing');

    // Simulate payment processing
    await new Promise((resolve) => setTimeout(resolve, 2000));

    setStep('success');
    setTimeout(() => {
      onComplete({
        orderId: 'ORD-' + Date.now(),
        total: 15000,
        paymentMethod: selectedMethod,
      });
    }, 1500);
  };

  return (
    <motion.div
      key="checkout"
      initial={{ opacity: 0, x: 100 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -100 }}
      className="flex h-full w-full flex-col bg-white"
    >
      <header className="flex items-center gap-4 px-6 pt-6 pb-4">
        <button onClick={onBack} className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary-100">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
        </button>
        <h1 className="text-2xl font-bold text-secondary-900">Payment</h1>
      </header>

      <div className="flex-1 px-6">
        <AnimatePresence mode="wait">
          {step === 'select_method' && (
            <motion.div
              key="select"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-4"
            >
              <h2 className="text-lg font-semibold text-secondary-700 mb-4">
                Select payment method
              </h2>

              <button
                onClick={() => setSelectedMethod('card')}
                className={`flex w-full items-center gap-4 rounded-2xl border-2 p-6 transition-all ${
                  selectedMethod === 'card'
                    ? 'border-primary bg-primary/5'
                    : 'border-secondary-200 hover:border-secondary-300'
                }`}
              >
                <span className="text-3xl">💳</span>
                <div className="text-left">
                  <p className="font-semibold text-secondary-900">Card</p>
                  <p className="text-sm text-secondary-500">Credit or debit card</p>
                </div>
              </button>

              <button
                onClick={() => setSelectedMethod('cash')}
                className={`flex w-full items-center gap-4 rounded-2xl border-2 p-6 transition-all ${
                  selectedMethod === 'cash'
                    ? 'border-primary bg-primary/5'
                    : 'border-secondary-200 hover:border-secondary-300'
                }`}
              >
                <span className="text-3xl">💵</span>
                <div className="text-left">
                  <p className="font-semibold text-secondary-900">Cash</p>
                  <p className="text-sm text-secondary-500">Pay with cash</p>
                </div>
              </button>

              <button
                onClick={() => setSelectedMethod('face_balance')}
                className={`flex w-full items-center gap-4 rounded-2xl border-2 p-6 transition-all ${
                  selectedMethod === 'face_balance'
                    ? 'border-primary bg-primary/5'
                    : 'border-secondary-200 hover:border-secondary-300'
                }`}
              >
                <span className="text-3xl">😊</span>
                <div className="text-left">
                  <p className="font-semibold text-secondary-900">Face Balance</p>
                  <p className="text-sm text-secondary-500">Pay with your account balance</p>
                </div>
              </button>

              <div className="pt-4">
                <Button
                  size="kiosk-lg"
                  className="w-full"
                  disabled={!selectedMethod}
                  onClick={handlePay}
                >
                  Pay $15,000
                </Button>
              </div>
            </motion.div>
          )}

          {step === 'processing' && (
            <motion.div
              key="processing"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center h-full"
            >
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                className="mb-8"
              >
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 6v6l4 2" />
                </svg>
              </motion.div>
              <h2 className="text-2xl font-semibold text-secondary-900 mb-2">
                Processing Payment
              </h2>
              <p className="text-secondary-500">Please wait while we process your payment...</p>
            </motion.div>
          )}

          {step === 'success' && (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center h-full"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 200 }}
                className="mb-8 flex h-24 w-24 items-center justify-center rounded-full bg-success/10"
              >
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2">
                  <path d="M20 6L9 17l-5-5" />
                </svg>
              </motion.div>
              <h2 className="text-2xl font-semibold text-secondary-900 mb-2">
                Payment Successful!
              </h2>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
