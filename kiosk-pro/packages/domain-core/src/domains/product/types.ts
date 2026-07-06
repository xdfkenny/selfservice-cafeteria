export interface ProductMetadata {
  barcode?: string;
  tags?: string[];
  nutritionalInfo?: NutritionalInfo;
  allergens?: string[];
  weight?: number;
  unit?: string;
  isDigital?: boolean;
  isService?: boolean;
  [key: string]: unknown;
}

export interface NutritionalInfo {
  calories?: number;
  protein?: number;
  carbs?: number;
  fat?: number;
  sodium?: number;
}
