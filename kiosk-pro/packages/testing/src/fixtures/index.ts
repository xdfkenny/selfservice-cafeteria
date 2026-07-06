export const FIXTURES = {
  products: {
    burger: {
      sku: 'BURG-001',
      name: 'Classic Burger',
      price: 5500,
      category: 'Burgers',
    },
    fries: {
      sku: 'FRY-001',
      name: 'French Fries',
      price: 2500,
      category: 'Sides',
    },
    soda: {
      sku: 'SOD-001',
      name: 'Cola Soda',
      price: 1500,
      category: 'Drinks',
    },
  },
  orders: {
    simpleOrder: {
      items: [
        { productSku: 'BURG-001', quantity: 2 },
        { productSku: 'FRY-001', quantity: 1 },
      ],
    },
  },
  users: {
    admin: {
      email: 'admin@kiosk.local',
      role: 'admin' as const,
      password: 'admin123',
    },
    cashier: {
      email: 'cashier@kiosk.local',
      role: 'cashier' as const,
      password: 'cashier123',
    },
  },
};
