export interface ProductDTO {
  id: string;
  sku: string;
  name: Record<string, string>;
  description: Record<string, string>;
  price: number;
  currency: string;
  categoryId: string;
  images: Array<{ url: string; alt: Record<string, string> }>;
  stock: number;
  metadata: Record<string, unknown>;
  isAvailable: boolean;
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface CategoryDTO {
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

export interface OrderDTO {
  id: string;
  status: string;
  items: OrderItemDTO[];
  total: number;
  subtotal: number;
  tax: number;
  paymentMethod: string | null;
  paymentStatus: string | null;
  paymentReference: string | null;
  faceRecordId: string | null;
  customerName: string | null;
  customerEmail: string | null;
  createdAt: string;
  completedAt: string | null;
}

export interface OrderItemDTO {
  id: string;
  productId: string;
  name: Record<string, string>;
  unitPrice: number;
  quantity: number;
  subtotal: number;
}

export interface FaceRecordDTO {
  id: string;
  hasPin: boolean;
  balance: number;
  currency: string;
  name: string | null;
  email: string | null;
  createdAt: string;
  lastUsedAt: string;
  version: number;
}

export interface UserDTO {
  id: string;
  email: string;
  name: Record<string, string>;
  role: string;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PeerDTO {
  id: string;
  endpoint: { host: string; port: number; protocol: string };
  lastSeen: string;
  capabilities: string[];
  trustScore: string;
  latency: number;
  version: string;
  isConnected: boolean;
}

export interface AuditLogDTO {
  id: string;
  action: string;
  actorId: string | null;
  actorType: string;
  resource: string;
  resourceId: string | null;
  details: Record<string, unknown> | null;
  ip: string | null;
  timestamp: string;
}
