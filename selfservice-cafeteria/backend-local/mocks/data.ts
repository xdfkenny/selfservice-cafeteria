import { faker } from '@faker-js/faker'
import type { User, Product, Order, Transaction } from '../../shared/types'

export const MOCK_USERS: User[] = Array.from({ length: 20 }, (_, i) => ({
  id: `user-${i + 1}`,
  name: faker.person.fullName(),
  email: faker.internet.email(),
  grade: faker.helpers.arrayElement(['6th', '7th', '8th', '9th', '10th', '11th', '12th']),
  photo: `/images/avatars/avatar-${i + 1}.svg`,
  balance: faker.number.int({ min: 1000, max: 5000 }),
  pinHash: [
    '$2b$10$9Il8rujG8dxY6hfVeexnhuOjWOEPp3tvH1S8EpQ8SHTkJoKNn1Nna',
    '$2b$10$I7oMwMP076WSAKujmlleceDXhL.HqM6Y9zj7gsdHIzdbdPYN/ogtm',
    '$2b$10$gNOrfjulBkwwNh/A9r7Ao.SPgr8JtdUiRQ1pQ6OfUCXi5MgczHg7W',
    '$2b$10$vldrPk0toGpyUmnk2jrZCOTMBXUWDzapIAUBAVN.6QfVROzr5OrEO',
    '$2b$10$gxiSoJo8pr8//KHyfnF/GeuU.3t7.9oWY.iZzfQe3tw5FLvAHTzc2',
    '$2b$10$dnHE4YT/QO6fzvHASGzrCOHzoNlE93xIU1cgJEJJYbTyFExca.ItW',
    '$2b$10$8ICNq5AycwmddVjnTpWvouIjIT7ldvO2LU2XxTpCIf1rhtdyH2O7y',
    '$2b$10$6PoYXiCfjhR7pVgDeogej.pKIOrAL2vjuZ3hj7FCVn7cY0pZGJOo2',
    '$2b$10$wP.jFwI218qWcyqZOg1Rmetu034.zGdSMSuyqEeIkmvhtU3pGwOeK',
    '$2b$10$ibn3Jgx3v6NlSzJPFBxXJuxB/lPXmle/CZ3oHiJJP46TtYB3QUD3q',
    '$2b$10$vJVFcrtLmRoQFtiwfIJ/LukYczOMvOB.XOEem02.ngXEU3b6V2vKS',
    '$2b$10$tPky4kxxN1FFzpWUCpNXw.gq63K7yAwbtFKg2zWXG.2XFBUhtnxTq',
    '$2b$10$Ej35lBv0WShbb70kNRdj/u1XuqHA.ZHmUUTCQHJUBknwcpYZQeVW.',
    '$2b$10$Id7sDVLITwHB9KBuCZ6ufeyQVc0k7t9uKcCpktkNV9/wgVW19kpp.',
    '$2b$10$g5B3WhFPl1rAXvyPA9p4yOyDi5EyPctLPmpRenShnjjjPbT2ENr26',
    '$2b$10$hPithj71wBQCjDgp44Z/RuwXoOm1b./6sGpoyiKHkkBCHexa0t5ce',
    '$2b$10$YlSn.Fbx.wBtXd3Tn9VTS.PloqsSpinAZgeu.729P3BNWvdNdy6xm',
    '$2b$10$XxKv8jLoKOegE.wjtbq7xeDWYE0GFGDwFD96V.oXJsAJEnClPAKyS',
    '$2b$10$I1qsGO7m/Edeox63ZJgpWeBQbkqYwG/m0F9EJCP/PSHm.qhAPdftK',
    '$2b$10$AOKPAe7JwNQPRjzmSTHL.uoPW55x0.9usicm3HmgQXG9g6zttI7F6'
  ][i],
  faceDescriptor: Array.from({ length: 128 }, () => faker.number.float({ min: -1, max: 1 })),
  dietaryPreferences: faker.helpers.arrayElements(['vegetarian', 'vegan', 'gluten-free', 'halal'], { min: 0, max: 2 }),
  allergies: faker.helpers.arrayElements(['nuts', 'dairy', 'gluten', 'seafood', 'eggs'], { min: 0, max: 2 }),
  language: faker.helpers.arrayElement(['en', 'es', 'zh', 'fr']),
  isScholarship: faker.datatype.boolean(0.2),
  createdAt: faker.date.past()
}))

const CATEGORIES = ['hot-meals', 'cold-meals', 'snacks', 'beverages', 'desserts', 'specials'] as const

const PRODUCT_NAMES = [
  { en: 'Chicken Rice Bowl', es: 'Tazon de Arroz con Pollo', zh: '鸡肉饭', fr: 'Bol de Riz au Poulet' },
  { en: 'Beef Tacos', es: 'Tacos de Carne', zh: '牛肉塔可', fr: 'Tacos au Bœuf' },
  { en: 'Vegetable Pasta', es: 'Pasta de Vegetales', zh: '蔬菜意面', fr: 'Pates aux Legumes' },
  { en: 'Grilled Chicken Sandwich', es: 'Sandwich de Pollo', zh: '烤鸡三明治', fr: 'Sandwich au Poulet Grille' },
  { en: 'Caesar Salad', es: 'Ensalada Cesar', zh: '凯撒沙拉', fr: 'Salade Cesar' },
  { en: 'Fruit Cup', es: 'Copa de Frutas', zh: '水果杯', fr: 'Coupe de Fruits' },
  { en: 'Yogurt Parfait', es: 'Yogurt Parfait', zh: '酸奶冻糕', fr: 'Parfait au Yaourt' },
  { en: 'Cheese Pizza', es: 'Pizza de Queso', zh: '芝士披萨', fr: 'Pizza au Fromage' },
  { en: 'Turkey Wrap', es: 'Wrap de Pavo', zh: '火鸡卷', fr: 'Wrap a la Dinde' },
  { en: 'Fish and Chips', es: 'Pescado con Papas', zh: '炸鱼薯条', fr: 'Fish and Chips' },
  { en: 'Bean Burrito', es: 'Burrito de Frijoles', zh: '豆卷饼', fr: 'Burrito aux Haricots' },
  { en: 'Chicken Nuggets', es: 'Nuggets de Pollo', zh: '鸡块', fr: 'Nuggets de Poulet' },
  { en: 'Quinoa Bowl', es: 'Tazon de Quinua', zh: '藜麦碗', fr: 'Bol de Quinoa' },
  { en: 'Soup of the Day', es: 'Sopa del Dia', zh: '每日例汤', fr: 'Soupe du Jour' },
  { en: 'Grilled Cheese', es: 'Queso Fundido', zh: '烤奶酪', fr: 'Fromage Grille' },
  { en: 'Orange Juice', es: 'Jugo de Naranja', zh: '橙汁', fr: 'Jus d\'Orange' },
  { en: 'Chocolate Milk', es: 'Leche con Chocolate', zh: '巧克力奶', fr: 'Lait au Chocolat' },
  { en: 'Bottled Water', es: 'Agua Embotellada', zh: '瓶装水', fr: 'Eau en Bouteille' },
  { en: 'Iced Tea', es: 'Te Helado', zh: '冰茶', fr: 'The Glace' },
  { en: 'Apple', es: 'Manzana', zh: '苹果', fr: 'Pomme' },
  { en: 'Banana', es: 'Banana', zh: '香蕉', fr: 'Banane' },
  { en: 'Granola Bar', es: 'Barra de Granola', zh: '格兰诺拉棒', fr: 'Barre de Granola' },
  { en: 'Chocolate Chip Cookie', es: 'Galleta con Chispas', zh: '巧克力曲奇', fr: 'Cookie aux Pepites' },
  { en: 'Brownie', es: 'Brownie', zh: '布朗尼', fr: 'Brownie' },
  { en: 'Ice Cream Cup', es: 'Helado', zh: '冰淇淋杯', fr: 'Glace' },
  { en: 'Chips', es: 'Papas Fritas', zh: '薯片', fr: 'Chips' },
  { en: 'Pretzels', es: 'Pretzels', zh: '椒盐脆饼', fr: 'Bretzels' },
  { en: 'Smoothie', es: 'Batido', zh: '冰沙', fr: 'Smoothie' },
  { en: 'Special Combo', es: 'Combo Especial', zh: '特选套餐', fr: 'Menu Special' },
  { en: 'Daily Special', es: 'Especial del Dia', zh: '每日特餐', fr: 'Plat du Jour' }
]

const regularProducts: Product[] = PRODUCT_NAMES.map((names, i) => {
  const category = CATEGORIES[i % CATEGORIES.length]
  return {
    id: `product-${i + 1}`,
    name: names.en,
    nameTranslations: names,
    description: faker.lorem.sentence(),
    descriptionTranslations: {
      en: faker.lorem.sentence(),
      es: faker.lorem.sentence(),
      zh: faker.lorem.sentence(),
      fr: faker.lorem.sentence()
    },
    price: faker.number.int({ min: 500, max: 3500 }),
    category,
    image: `/images/products/product-${i + 1}.svg`,
    allergens: faker.helpers.arrayElements(['nuts', 'dairy', 'gluten', 'seafood', 'eggs', 'soy'], { min: 0, max: 3 }),
    dietaryTags: faker.helpers.arrayElements(['vegetarian', 'vegan', 'gluten-free', 'halal', 'kosher', 'low-sodium', 'low-sugar'], { min: 0, max: 3 }),
    nutrition: {
      calories: faker.number.int({ min: 50, max: 800 }),
      protein: faker.number.float({ min: 0, max: 40 }),
      carbs: faker.number.float({ min: 5, max: 100 }),
      fat: faker.number.float({ min: 0, max: 40 }),
      sodium: faker.number.int({ min: 10, max: 1500 }),
      sugar: faker.number.float({ min: 0, max: 50 })
    },
    stock: faker.number.int({ min: 0, max: 50 }),
    isAvailable: faker.datatype.boolean(0.9),
    isDailySpecial: i >= 28
  }
})

const COMBO_DEFINITIONS = [
  {
    name: { en: 'Lunch Combo', es: 'Combo Almuerzo', zh: '午餐套餐', fr: 'Menu Dejeuner' },
    items: [{ productId: 'product-1', quantity: 1 }, { productId: 'product-16', quantity: 1 }, { productId: 'product-20', quantity: 1 }],
    discount: 0.12
  },
  {
    name: { en: 'Snack Pack', es: 'Paquete Snack', zh: '零食包', fr: 'Pack Snack' },
    items: [{ productId: 'product-22', quantity: 1 }, { productId: 'product-23', quantity: 1 }, { productId: 'product-18', quantity: 1 }],
    discount: 0.10
  },
  {
    name: { en: 'Beverage Bundle', es: 'Paquete Bebidas', zh: '饮料组合', fr: 'Pack Boissons' },
    items: [{ productId: 'product-16', quantity: 1 }, { productId: 'product-17', quantity: 1 }, { productId: 'product-19', quantity: 1 }],
    discount: 0.15
  },
  {
    name: { en: 'Student Special', es: 'Especial Estudiante', zh: '学生特餐', fr: 'Special Etudiant' },
    items: [{ productId: 'product-4', quantity: 1 }, { productId: 'product-6', quantity: 1 }, { productId: 'product-18', quantity: 1 }],
    discount: 0.13
  },
  {
    name: { en: 'Healthy Choice', es: 'Opcion Saludable', zh: '健康之选', fr: 'Choix Sante' },
    items: [{ productId: 'product-3', quantity: 1 }, { productId: 'product-13', quantity: 1 }, { productId: 'product-16', quantity: 1 }],
    discount: 0.11
  }
]

const comboProducts: Product[] = COMBO_DEFINITIONS.map((combo, i) => {
  const originalPrice = combo.items.reduce((sum, item) => {
    const product = regularProducts.find(p => p.id === item.productId)
    return sum + (product ? product.price * item.quantity : 0)
  }, 0)
  const price = Math.round(originalPrice * (1 - combo.discount))

  return {
    id: `combo-${i + 1}`,
    name: combo.name.en,
    nameTranslations: combo.name,
    description: faker.lorem.sentence(),
    descriptionTranslations: {
      en: faker.lorem.sentence(),
      es: faker.lorem.sentence(),
      zh: faker.lorem.sentence(),
      fr: faker.lorem.sentence()
    },
    price,
    originalPrice,
    category: 'specials',
    image: `/images/products/combo-${i + 1}.svg`,
    allergens: [],
    dietaryTags: ['vegetarian'],
    nutrition: {
      calories: faker.number.int({ min: 200, max: 1000 }),
      protein: faker.number.float({ min: 5, max: 50 }),
      carbs: faker.number.float({ min: 20, max: 120 }),
      fat: faker.number.float({ min: 5, max: 40 }),
      sodium: faker.number.int({ min: 50, max: 2000 }),
      sugar: faker.number.float({ min: 5, max: 60 })
    },
    stock: faker.number.int({ min: 10, max: 50 }),
    isAvailable: true,
    isDailySpecial: false,
    isCombo: true,
    comboItems: combo.items,
    discountPercent: Math.round(combo.discount * 100)
  }
})

export const MOCK_PRODUCTS: Product[] = [...regularProducts, ...comboProducts]

export const MOCK_ORDERS: Order[] = Array.from({ length: 50 }, (_, i) => ({
  id: `order-${i + 1}`,
  userId: faker.helpers.arrayElement(MOCK_USERS).id,
  items: Array.from({ length: faker.number.int({ min: 1, max: 5 }) }, () => ({
    product: faker.helpers.arrayElement(MOCK_PRODUCTS),
    quantity: faker.number.int({ min: 1, max: 3 }),
    customizations: []
  })),
  total: faker.number.int({ min: 500, max: 5000 }),
  status: faker.helpers.arrayElement(['pending', 'preparing', 'ready', 'completed', 'cancelled']),
  orderNumber: `ORD-${String(i + 1).padStart(4, '0')}`,
  createdAt: faker.date.recent({ days: 30 }),
  completedAt: faker.datatype.boolean(0.7) ? faker.date.recent({ days: 30 }) : undefined,
  rating: faker.datatype.boolean(0.5) ? faker.number.int({ min: 1, max: 5 }) : undefined
}))

export const MOCK_TRANSACTIONS: Transaction[] = Array.from({ length: 100 }, (_, i) => ({
  id: `txn-${i + 1}`,
  userId: faker.helpers.arrayElement(MOCK_USERS).id,
  orderId: faker.datatype.boolean(0.7) ? `order-${faker.number.int({ min: 1, max: 50 })}` : undefined,
  type: faker.helpers.arrayElement(['purchase', 'recharge', 'refund']),
  amount: faker.number.int({ min: 100, max: 3000 }),
  balanceAfter: faker.number.int({ min: 0, max: 5000 }),
  description: faker.lorem.sentence(),
  createdAt: faker.date.recent({ days: 60 })
}))

export const KIOSK_SETTINGS = {
  idleTimeoutSeconds: 60,
  sessionTimeoutSeconds: 300,
  maxPinAttempts: 3,
  lowBalanceThreshold: 500,
  currency: 'VES',
  currencySymbol: 'Bs.'
}
