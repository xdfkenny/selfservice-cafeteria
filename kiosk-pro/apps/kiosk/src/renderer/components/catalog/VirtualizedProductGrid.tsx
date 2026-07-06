import { useRef } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useCallback } from 'react';
import { cn } from '@kiosk-pro/design-system';

export interface VirtualProduct {
  id: string;
  name: string;
  description?: string;
  price: number;
  currency?: string;
  imageUrl?: string;
  stock: number;
  category?: string;
}

interface VirtualizedProductGridProps {
  products: VirtualProduct[];
  columns: number;
  onSelect: (product: VirtualProduct) => void;
  onAddToCart: (product: VirtualProduct) => void;
  className?: string;
}

import { ProductCard } from '@kiosk-pro/design-system';

export function VirtualizedProductGrid({
  products,
  columns,
  onSelect,
  onAddToCart,
  className,
}: VirtualizedProductGridProps) {
  const parentRef = useRef<HTMLDivElement>(null);

  const rowCount = Math.ceil(products.length / columns);

  const virtualizer = useVirtualizer({
    count: rowCount,
    getScrollElement: () => parentRef.current,
    estimateSize: useCallback(() => 360, []),
    overscan: 3,
  });

  const virtualRows = virtualizer.getVirtualItems();

  return (
    <div
      ref={parentRef}
      className={cn('h-full overflow-auto no-scrollbar', className)}
      style={{ contain: 'strict' }}
    >
      <div
        style={{
          height: `${virtualizer.getTotalSize()}px`,
          width: '100%',
          position: 'relative',
        }}
      >
        {virtualRows.map((virtualRow) => {
          const rowIndex = virtualRow.index;
          const startIndex = rowIndex * columns;
          const rowProducts = products.slice(startIndex, startIndex + columns);

          return (
            <div
              key={virtualRow.key}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: `${virtualRow.size}px`,
                transform: `translateY(${virtualRow.start}px)`,
              }}
              className="grid grid-cols-3 gap-4 px-4"
            >
              {rowProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onSelect={() => onSelect(product)}
                  onAddToCart={() => onAddToCart(product)}
                />
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
