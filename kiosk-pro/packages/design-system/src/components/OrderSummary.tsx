import { cn } from '../theme';

export interface OrderSummaryProps {
  subtotal: number;
  tax?: number;
  taxRate?: number;
  total: number;
  currency?: string;
  itemCount: number;
  className?: string;
}

export function OrderSummary({
  subtotal,
  tax,
  taxRate = 19,
  total,
  currency = 'CLP',
  itemCount,
  className,
}: OrderSummaryProps) {
  const formatPrice = (amount: number) => {
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency,
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const displayTax = tax ?? Math.round(subtotal * (taxRate / 100));

  return (
    <div className={cn('rounded-2xl bg-secondary-50 p-6', className)}>
      <h3 className="text-lg font-semibold text-secondary-900 mb-4">
        Order Summary ({itemCount} {itemCount === 1 ? 'item' : 'items'})
      </h3>

      <div className="space-y-3">
        <div className="flex justify-between text-secondary-600">
          <span>Subtotal</span>
          <span>{formatPrice(subtotal)}</span>
        </div>

        <div className="flex justify-between text-secondary-600">
          <span>Tax ({taxRate}%)</span>
          <span>{formatPrice(displayTax)}</span>
        </div>

        <div className="border-t border-secondary-200 pt-3">
          <div className="flex justify-between text-lg font-bold text-secondary-900">
            <span>Total</span>
            <span>{formatPrice(total)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
