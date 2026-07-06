import sharp from 'sharp';
import { LRUCache } from 'lru-cache';

export interface ImageVariant {
  name: string;
  width: number;
  height: number;
  quality: number;
  format: 'webp' | 'jpeg' | 'png';
  fit: 'cover' | 'contain' | 'fill';
}

export interface ProcessedImage {
  source: string;
  variants: Record<string, { buffer: Buffer; variant: ImageVariant }>;
}

export const PRODUCT_IMAGE_VARIANTS: ImageVariant[] = [
  { name: 'thumbnail', width: 200, height: 200, quality: 80, format: 'webp', fit: 'cover' },
  { name: 'card', width: 400, height: 400, quality: 85, format: 'webp', fit: 'cover' },
  { name: 'detail', width: 800, height: 800, quality: 90, format: 'webp', fit: 'contain' },
  { name: 'zoom', width: 1200, height: 1200, quality: 95, format: 'webp', fit: 'contain' },
];

export interface BlobStorage {
  get(key: string): Promise<Buffer | null>;
  put(key: string, data: Buffer): Promise<void>;
}

export class ImagePipeline {
  private cache: LRUCache<string, Buffer>;

  constructor(private readonly storage: BlobStorage) {
    this.cache = new LRUCache<string, Buffer>({
      maxSize: 100 * 1024 * 1024,
      sizeCalculation: (value) => value.length,
    });
  }

  async process(sourceUrl: string, variants: ImageVariant[]): Promise<ProcessedImage> {
    const source = await this.fetchSource(sourceUrl);
    const results: ProcessedImage['variants'] = {};

    await Promise.all(
      variants.map(async (variant) => {
        const cacheKey = `${sourceUrl}:${variant.name}`;
        const cached = this.cache.get(cacheKey);

        if (cached) {
          results[variant.name] = { buffer: cached, variant };
          return;
        }

        const processed = await sharp(source)
          .resize(variant.width, variant.height, {
            fit: variant.fit,
            withoutEnlargement: true,
          })
          .toFormat(variant.format, { quality: variant.quality })
          .toBuffer();

        this.cache.set(cacheKey, processed);
        results[variant.name] = { buffer: processed, variant };
      }),
    );

    return { source: sourceUrl, variants: results };
  }

  async prewarm(productImages: string[]): Promise<void> {
    await Promise.all(
      productImages.map((url) => this.process(url, PRODUCT_IMAGE_VARIANTS)),
    );
  }

  private async fetchSource(url: string): Promise<Buffer> {
    const fromStorage = await this.storage.get(url);
    if (fromStorage) return fromStorage;

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch image: ${response.status}`);
    }
    const buffer = Buffer.from(await response.arrayBuffer());
    await this.storage.put(url, buffer);
    return buffer;
  }
}
