import { CategoryId } from '../../../shared/identifiers';
import { LocalizedString, ImageUrl } from '../../../shared/value-objects';

export class Category {
  private constructor(
    public readonly id: CategoryId,
    public readonly name: LocalizedString,
    public readonly description: LocalizedString,
    public readonly image: ImageUrl | null,
    public readonly parentId: CategoryId | null,
    public readonly sortOrder: number,
    public readonly isActive: boolean,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
  ) {}

  static create(props: CreateCategoryProps): Category {
    return new Category(
      CategoryId.generate(),
      props.name,
      props.description,
      props.image || null,
      props.parentId || null,
      props.sortOrder ?? 0,
      props.isActive ?? true,
      new Date(),
      new Date(),
    );
  }

  toSnapshot(): CategorySnapshot {
    return {
      id: this.id.value,
      name: this.name.translations,
      description: this.description.translations,
      image: this.image ? { url: this.image.url, alt: this.image.alt.translations } : null,
      parentId: this.parentId?.value || null,
      sortOrder: this.sortOrder,
      isActive: this.isActive,
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    };
  }
}

export interface CreateCategoryProps {
  name: LocalizedString;
  description: LocalizedString;
  image?: ImageUrl;
  parentId?: CategoryId;
  sortOrder?: number;
  isActive?: boolean;
}

export interface CategorySnapshot {
  id: string;
  name: Record<string, string>;
  description: Record<string, string>;
  image: { url: string; alt: Record<string, string> } | null;
  parentId: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
