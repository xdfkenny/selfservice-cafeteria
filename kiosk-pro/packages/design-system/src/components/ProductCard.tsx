import { cn } from '../theme';

export interface ProductCardData {
  id: string;
  name: string;
  description?: string;
  price: number;
  currency?: string;
  imageUrl?: string;
  stock: number;
  category?: string;
}

export interface ProductCardProps {
  product: ProductCardData;
  layout?: 'grid' | 'list' | 'compact';
  onSelect?: (product: ProductCardData) => void;
  onAddToCart?: (product: ProductCardData) => void;
  className?: string;
}

export function ProductCard({
  product,
  layout = 'grid',
  onSelect,
  onAddToCart,
  className,
}: ProductCardProps) {
  const formatPrice = (amount: number, currency = 'CLP') => {
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency,
      minimumFractionDigits: 0,
    }).format(amount);
  };

  if (layout === 'list') {
    return (
      <div
        className={cn(
          'flex items-center gap-4 rounded-xl border border-secondary-200 bg-white p-4',
          'transition-all duration-150 hover:shadow-md active:scale-[0.99]',
          'cursor-pointer select-none',
          className,
        )}
        onClick={() => onSelect?.(product)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && onSelect?.(product)}
      >
        <div className="h-20 w-20 flex-shrink-0 overflow-hidden rounded-lg bg-secondary-100">
          {product.imageUrl ? (
            <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-2xl">🍽</div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-secondary-900 truncate">{product.name}</h3>
          {product.description && (
            <p className="text-sm text-secondary-500 line-clamp-1">{product.description}</p>
          )}
          <div className="flex items-center gap-2 mt-1">
            <span className="text-lg font-bold text-primary">
              {formatPrice(product.price, product.currency)}
            </span>
            {product.stock <= 5 && product.stock > 0 && (
              <span className="text-xs text-warning">Only {product.stock} left</span>
            )}
            {product.stock === 0 && (
              <span className="text-xs text-danger">Out of stock</span>
            )}
          </div>
        </div>
        {onAddToCart && product.stock > 0 && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onAddToCart(product);
            }}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-white transition-colors hover:bg-primary-600 active:bg-primary-700"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
        )}
      </div>
    );
  }

  if (layout === 'compact') {
    return (
      <button
        onClick={() => onSelect?.(product)}
        className={cn(
          'flex flex-col items-center gap-1 rounded-xl border border-secondary-200 bg-white p-3',
          'transition-all duration-150 hover:shadow-md active:scale-[0.97]',
          'min-w-[80px]',
          className,
        )}
      >
        <div className="text-2xl">{product.imageUrl ? <img src={product.imageUrl} className="h-8 w-8 rounded" /> : '🍽'}</div>
        <span className="text-xs font-medium text-secondary-900 text-center leading-tight">{product.name}</span>
        <span className="text-xs font-bold text-primary">{formatPrice(product.price, product.currency)}</span>
      </button>
    );
  }

  // Grid layout (default)
  return (
    <div
      className={cn(
        'flex flex-col overflow-hidden rounded-2xl border border-secondary-200 bg-white',
        'transition-all duration-200 hover:shadow-lg hover:border-primary-200',
        'cursor-pointer select-none active:scale-[0.98]',
        className,
      )}
      onClick={() => onSelect?.(product)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onSelect?.(product)}
    >
      <div className="aspect-square overflow-hidden bg-secondary-100">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-5xl">🍽</div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-4">
        <h3 className="font-semibold text-secondary-900 line-clamp-1">{product.name}</h3>
        {product.description && (
          <p className="text-xs text-secondary-500 line-clamp-2">{product.description}</p>
        )}
        <div className="mt-auto flex items-center justify-between pt-2">
          <span className="text-xl font-bold text-primary">
            {formatPrice(product.price, product.currency)}
          </span>
          {product.stock <= 0 && (
            <span className="rounded-full bg-danger/10 px-2 py-0.5 text-xs text-danger">
              Sold out
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
