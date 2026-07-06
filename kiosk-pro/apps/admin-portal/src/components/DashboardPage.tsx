interface StatCardProps {
  title: string;
  value: string;
  change: string;
  icon: string;
  trend: 'up' | 'down' | 'neutral';
}

function StatCard({ title, value, change, icon, trend }: StatCardProps) {
  const trendColors = {
    up: 'text-success',
    down: 'text-danger',
    neutral: 'text-secondary-500',
  };

  return (
    <div className="rounded-2xl border border-secondary-200 bg-white p-6 transition-shadow hover:shadow-md">
      <div className="flex items-center justify-between mb-4">
        <span className="text-2xl">{icon}</span>
        <span className={`text-sm font-medium ${trendColors[trend]}`}>
          {change}
        </span>
      </div>
      <h3 className="text-3xl font-bold text-secondary-900">{value}</h3>
      <p className="text-sm text-secondary-500 mt-1">{title}</p>
    </div>
  );
}

export function DashboardPage() {
  return (
    <div className="flex-1 p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-secondary-900">Dashboard</h1>
        <p className="text-secondary-500 mt-1">Welcome to Kiosk Pro Admin</p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Revenue Today"
          value="$145,200"
          change="+12.5%"
          icon="💰"
          trend="up"
        />
        <StatCard
          title="Orders Today"
          value="284"
          change="+8.2%"
          icon="📦"
          trend="up"
        />
        <StatCard
          title="Active Kiosks"
          value="12"
          change="0%"
          icon="🖥"
          trend="neutral"
        />
        <StatCard
          title="Face Records"
          value="1,847"
          change="+5.3%"
          icon="😊"
          trend="up"
        />
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-secondary-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-secondary-900 mb-4">Recent Orders</h2>
          <div className="space-y-3">
            {[
              { id: '#1234', items: 3, total: '$15,500', status: 'completed' },
              { id: '#1233', items: 1, total: '$5,500', status: 'processing' },
              { id: '#1232', items: 5, total: '$22,300', status: 'completed' },
              { id: '#1231', items: 2, total: '$8,900', status: 'completed' },
            ].map((order) => (
              <div key={order.id} className="flex items-center justify-between rounded-xl bg-secondary-50 p-4">
                <div>
                  <p className="font-medium text-secondary-900">{order.id}</p>
                  <p className="text-sm text-secondary-500">{order.items} items</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-secondary-900">{order.total}</p>
                  <span className={`text-xs font-medium ${
                    order.status === 'completed' ? 'text-success' : 'text-warning'
                  }`}>
                    {order.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-secondary-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-secondary-900 mb-4">System Status</h2>
          <div className="space-y-4">
            {[
              { name: 'API Gateway', status: 'healthy' as const },
              { name: 'Database', status: 'healthy' as const },
              { name: 'P2P Network', status: 'healthy' as const, peers: 5 },
              { name: 'Face Recognition', status: 'healthy' as const },
              { name: 'POS Integration', status: 'degraded' as const },
            ].map((service) => (
              <div key={service.name} className="flex items-center justify-between rounded-xl bg-secondary-50 p-4">
                <div className="flex items-center gap-3">
                  <div className={`h-3 w-3 rounded-full ${
                    service.status === 'healthy' ? 'bg-success' : 'bg-warning'
                  }`} />
                  <span className="font-medium text-secondary-900">{service.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  {'peers' in service && (
                    <span className="text-sm text-secondary-500">{service.peers} peers</span>
                  )}
                  <span className={`text-sm font-medium ${
                    service.status === 'healthy' ? 'text-success' : 'text-warning'
                  }`}>
                    {service.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
