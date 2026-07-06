import {
  ProductId,
  CategoryId,
  SKU,
  Version,
} from '../../../shared/identifiers';
import {
  Money,
  LocalizedString,
  ImageUrl,
  StockQuantity,
  Discount,
} from '../../../shared/value-objects';
import { Result, Ok_ as Ok, Err_ as Err } from '../../../shared/result';
import { ProductError, InvalidPriceError, ProductOutOfStockError } from '../errors';
import { ProductMetadata } from '../types';

export class Product {
  private constructor(
    public readonly id: ProductId,
    public readonly sku: SKU,
    public readonly name: LocalizedString,
    public readonly description: LocalizedString,
    public readonly price: Money,
    public readonly categoryId: CategoryId,
    public readonly images: ImageUrl[],
    public readonly stock: StockQuantity,
    public readonly metadata: ProductMetadata,
    public readonly isAvailable: boolean,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly version: Version,
  ) {}

  static create(props: CreateProductProps): Product {
    return new Product(
      ProductId.generate(),
      new SKU(props.sku),
      props.name,
      props.description,
      props.price,
      props.categoryId,
      props.images || [],
      new StockQuantity(props.stock ?? 0),
      props.metadata || {},
      props.isAvailable ?? true,
      new Date(),
      new Date(),
      new Version(1),
    );
  }

  updatePrice(newPrice: Money): Result<Product, ProductError> {
    if (newPrice.isZero()) {
      return Err(new InvalidPriceError(newPrice.amount));
    }
    return Ok(new Product(
      this.id, this.sku, this.name, this.description,
      newPrice, this.categoryId, this.images,
      this.stock, this.metadata, this.isAvailable,
      this.createdAt, new Date(), this.version.increment(),
    ));
  }

  updateStock(delta: number): Result<Product, ProductError> {
    if (delta < 0 && !this.stock.isAvailable(Math.abs(delta))) {
      return Err(new ProductOutOfStockError(
        this.sku.value, this.stock.value, Math.abs(delta),
      ));
    }
    const newStock = delta >= 0
      ? this.stock.increase(delta)
      : this.stock.reduce(Math.abs(delta)).unwrap();
    return Ok(new Product(
      this.id, this.sku, this.name, this.description,
      this.price, this.categoryId, this.images,
      newStock, this.metadata, newStock.value > 0,
      this.createdAt, new Date(), this.version.increment(),
    ));
  }

  setAvailability(available: boolean): Product {
    return new Product(
      this.id, this.sku, this.name, this.description,
      this.price, this.categoryId, this.images,
      this.stock, this.metadata, available,
      this.createdAt, new Date(), this.version.increment(),
    );
  }

  updateDetails(props: Partial<UpdateProductProps>): Product {
    return new Product(
      this.id,
      this.sku,
      props.name || this.name,
      props.description || this.description,
      props.price || this.price,
      props.categoryId || this.categoryId,
      props.images || this.images,
      props.stock != null ? new StockQuantity(props.stock) : this.stock,
      props.metadata || this.metadata,
      props.isAvailable ?? this.isAvailable,
      this.createdAt,
      new Date(),
      this.version.increment(),
    );
  }

  applyDiscount(discount: Discount): Money {
    return discount.applyTo(this.price);
  }

  toSnapshot(): ProductSnapshot {
    return {
      id: this.id.value,
      sku: this.sku.value,
      name: this.name.translations,
      description: this.description.translations,
      price: this.price.toSnapshot(),
      categoryId: this.categoryId.value,
      images: this.images.map((img) => ({
        url: img.url,
        alt: img.alt.translations,
      })),
      stock: this.stock.value,
      metadata: this.metadata,
      isAvailable: this.isAvailable,
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
      version: this.version.value,
    };
  }

  static fromSnapshot(snapshot: ProductSnapshot): Product {
    return new Product(
      ProductId.from(snapshot.id),
      new SKU(snapshot.sku),
      LocalizedString.create(snapshot.name),
      LocalizedString.create(snapshot.description),
      Money.fromSnapshot(snapshot.price),
      CategoryId.from(snapshot.categoryId),
      snapshot.images.map(
        (img) => new ImageUrl(img.url, LocalizedString.create(img.alt)),
      ),
      new StockQuantity(snapshot.stock),
      snapshot.metadata,
      snapshot.isAvailable,
      new Date(snapshot.createdAt),
      new Date(snapshot.updatedAt),
      new Version(snapshot.version),
    );
  }
}

export interface CreateProductProps {
  sku: string;
  name: LocalizedString;
  description: LocalizedString;
  price: Money;
  categoryId: CategoryId;
  images?: ImageUrl[];
  stock?: number;
  metadata?: ProductMetadata;
  isAvailable?: boolean;
}

export interface UpdateProductProps {
  name?: LocalizedString;
  description?: LocalizedString;
  price?: Money;
  categoryId?: CategoryId;
  images?: ImageUrl[];
  stock?: number;
  metadata?: ProductMetadata;
  isAvailable?: boolean;
}

export interface ProductSnapshot {
  id: string;
  sku: string;
  name: Record<string, string>;
  description: Record<string, string>;
  price: { amount: number; currency: string };
  categoryId: string;
  images: Array<{ url: string; alt: Record<string, string> }>;
  stock: number;
  metadata: Record<string, unknown>;
  isAvailable: boolean;
  createdAt: string;
  updatedAt: string;
  version: number;
}
