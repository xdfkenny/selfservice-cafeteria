import { cn } from '../theme';

export interface CartItemData {
  id: string;
  name: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
  imageUrl?: string;
}

export interface CartItemProps {
  item: CartItemData;
  onUpdateQuantity?: (itemId: string, quantity: number) => void;
  onRemove?: (itemId: string) => void;
  className?: string;
}

export function CartItem({ item, onUpdateQuantity, onRemove, className }: CartItemProps) {
  const formatPrice = (amount: number) => {
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div
      className={cn(
        'flex items-center gap-4 rounded-xl border border-secondary-200 bg-white p-4',
        'animate-slide-up',
        className,
      )}
    >
      <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-xl bg-secondary-100">
        {item.imageUrl ? (
          <img src={item.imageUrl} alt={item.name} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xl">🍽</div>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <h4 className="font-medium text-secondary-900 truncate">{item.name}</h4>
        <p className="text-sm text-secondary-500">{formatPrice(item.unitPrice)} each</p>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => onUpdateQuantity?.(item.id, Math.max(1, item.quantity - 1))}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-secondary-300 text-secondary-600 hover:bg-secondary-100 active:bg-secondary-200 transition-colors"
            disabled={item.quantity <= 1}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M5 12h14" />
            </svg>
          </button>

          <span className="w-8 text-center font-semibold">{item.quantity}</span>

          <button
            onClick={() => onUpdateQuantity?.(item.id, item.quantity + 1)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-secondary-300 text-secondary-600 hover:bg-secondary-100 active:bg-secondary-200 transition-colors"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
        </div>

        <div className="w-24 text-right">
          <p className="font-bold text-secondary-900">{formatPrice(item.subtotal)}</p>
        </div>

        {onRemove && (
          <button
            onClick={() => onRemove(item.id)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-secondary-400 hover:bg-danger/10 hover:text-danger transition-colors"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}
