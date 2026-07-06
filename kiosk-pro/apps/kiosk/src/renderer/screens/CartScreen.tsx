import { useState } from 'react';
import { motion } from 'framer-motion';
import { Button, CartItem, OrderSummary } from '@kiosk-pro/design-system';
import type { CartItemData } from '@kiosk-pro/design-system';

interface CartScreenProps {
  onCheckout: () => void;
  onBack: () => void;
}

export function CartScreen({ onCheckout, onBack }: CartScreenProps) {
  const [items, setItems] = useState<CartItemData[]>([
    { id: '1', name: 'Classic Burger', unitPrice: 5500, quantity: 2, subtotal: 11000 },
    { id: '2', name: 'French Fries', unitPrice: 2500, quantity: 1, subtotal: 2500 },
    { id: '3', name: 'Soda', unitPrice: 1500, quantity: 1, subtotal: 1500 },
  ]);

  const updateQuantity = (itemId: string, quantity: number) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === itemId
          ? { ...item, quantity, subtotal: item.unitPrice * quantity }
          : item,
      ),
    );
  };

  const removeItem = (itemId: string) => {
    setItems((prev) => prev.filter((item) => item.id !== itemId));
  };

  const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0);
  const tax = Math.round(subtotal * 0.19);
  const total = subtotal + tax;

  return (
    <motion.div
      key="cart"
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
        <h1 className="text-2xl font-bold text-secondary-900">Your Order</h1>
      </header>

      <div className="flex-1 overflow-y-auto px-6">
        <div className="space-y-3">
          {items.map((item) => (
            <CartItem
              key={item.id}
              item={item}
              onUpdateQuantity={updateQuantity}
              onRemove={removeItem}
            />
          ))}
        </div>

        {items.length === 0 && (
          <div className="flex h-full items-center justify-center text-secondary-400">
            <div className="text-center">
              <div className="text-6xl mb-4">🛒</div>
              <p className="text-lg">Your cart is empty</p>
            </div>
          </div>
        )}
      </div>

      {items.length > 0 && (
        <div className="border-t border-secondary-200 px-6 py-4 space-y-4">
          <OrderSummary
            subtotal={subtotal}
            tax={tax}
            total={total}
            itemCount={items.reduce((sum, i) => sum + i.quantity, 0)}
          />

          <Button size="kiosk-lg" className="w-full" onClick={onCheckout}>
            Proceed to Checkout
          </Button>
        </div>
      )}
    </motion.div>
  );
}
