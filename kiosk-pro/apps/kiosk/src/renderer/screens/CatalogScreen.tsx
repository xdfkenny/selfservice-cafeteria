import { useState } from 'react';
import { motion } from 'framer-motion';
import { ProductCard, SearchInput, Button } from '@kiosk-pro/design-system';
import type { ProductCardData } from '@kiosk-pro/design-system';

interface CatalogScreenProps {
  onCart: () => void;
}

const MOCK_PRODUCTS: ProductCardData[] = [
  { id: '1', name: 'Classic Burger', description: 'Beef patty with lettuce and tomato', price: 5500, stock: 20, category: 'Burgers' },
  { id: '2', name: 'French Fries', description: 'Crispy golden fries', price: 2500, stock: 50, category: 'Sides' },
  { id: '3', name: 'Soda', description: 'Refreshing carbonated drink', price: 1500, stock: 100, category: 'Drinks' },
  { id: '4', name: 'Ice Cream', description: 'Vanilla soft serve', price: 1800, stock: 30, category: 'Desserts' },
  { id: '5', name: 'Pepperoni Pizza', description: 'Classic pepperoni pizza slice', price: 8900, stock: 15, category: 'Pizza' },
  { id: '6', name: 'Caesar Salad', description: 'Fresh caesar with croutons', price: 6200, stock: 25, category: 'Salads' },
  { id: '7', name: 'Chicken Nuggets', description: '6-piece chicken nuggets', price: 4200, stock: 40, category: 'Chicken' },
  { id: '8', name: 'Milkshake', description: 'Thick chocolate milkshake', price: 3500, stock: 35, category: 'Drinks' },
  { id: '9', name: 'Apple Pie', description: 'Warm apple pie dessert', price: 2200, stock: 20, category: 'Desserts' },
  { id: '10', name: 'Hot Dog', description: 'Classic hot dog with toppings', price: 3800, stock: 45, category: 'Burgers' },
];

const CATEGORIES = ['All', 'Burgers', 'Sides', 'Drinks', 'Desserts', 'Pizza', 'Salads', 'Chicken'];

export function CatalogScreen({ onCart }: CatalogScreenProps) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const filtered = MOCK_PRODUCTS.filter((p) => {
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <motion.div
      key="catalog"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex h-full w-full flex-col bg-white"
    >
      <header className="flex items-center justify-between px-6 pt-6 pb-4">
        <h1 className="text-2xl font-bold text-secondary-900">Menu</h1>
        <Button variant="outline" size="sm" onClick={onCart}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="mr-2">
            <circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" />
            <path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6" />
          </svg>
          Cart
        </Button>
      </header>

      <div className="px-6 pb-4">
        <SearchInput value={search} onChange={(e) => setSearch(e.target.value)} onClear={() => setSearch('')} />
      </div>

      <div className="flex gap-2 overflow-x-auto px-6 pb-4 no-scrollbar">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-colors ${
              selectedCategory === cat
                ? 'bg-primary text-white'
                : 'bg-secondary-100 text-secondary-600 hover:bg-secondary-200'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto px-6 pb-6">
        <div className="grid grid-cols-2 gap-4">
          {filtered.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              layout="grid"
            />
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="flex h-full items-center justify-center text-secondary-400">
            No products found
          </div>
        )}
      </div>
    </motion.div>
  );
}
