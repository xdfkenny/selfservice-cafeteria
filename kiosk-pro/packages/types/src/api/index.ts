export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface HealthStatus {
  status: 'ok' | 'degraded' | 'down';
  uptime: number;
  timestamp: string;
  services: Record<string, 'healthy' | 'degraded' | 'down'>;
}

export interface DashboardStats {
  totalOrders: number;
  totalRevenue: number;
  activeProducts: number;
  totalFaceRecords: number;
  activeKiosks: number;
  ordersToday: number;
  revenueToday: number;
}
