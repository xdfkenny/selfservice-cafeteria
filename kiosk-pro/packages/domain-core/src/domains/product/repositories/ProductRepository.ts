import { Option } from '../../../shared/option';
import { ProductId, CategoryId, SKU } from '../../../shared/identifiers';
import { Product } from '../entities/Product';
import { Category } from '../entities/Category';

export interface ProductRepository {
  findById(id: ProductId): Promise<Option<Product>>;
  findBySKU(sku: SKU): Promise<Option<Product>>;
  findAvailable(): Promise<Product[]>;
  findByCategory(categoryId: CategoryId): Promise<Product[]>;
  search(query: string): Promise<Product[]>;
  save(product: Product): Promise<void>;
  saveMany(products: Product[]): Promise<void>;
  delete(id: ProductId): Promise<void>;
  count(): Promise<number>;
}

export interface CategoryRepository {
  findById(id: CategoryId): Promise<Option<Category>>;
  findAll(): Promise<Category[]>;
  findActive(): Promise<Category[]>;
  save(category: Category): Promise<void>;
  delete(id: CategoryId): Promise<void>;
}
