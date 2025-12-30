import { Sidebar } from "@/components/Sidebar";
import { BottomNav } from "@/components/BottomNav";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useLanguage } from "@/contexts/LanguageContext";
import { 
  Building2, 
  Receipt, 
  TrendingUp, 
  DollarSign,
  Calendar,
  ArrowUpRight,
  ArrowDownRight,
  Loader2
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts";

interface DashboardStats {
  totalMerchants: number;
  activeMerchants: number;
  totalSales: number;
  totalRevenue: number;
  totalVatCollected: number;
  todaySales: number;
  todayRevenue: number;
  todayVat: number;
  recentSales: any[];
  topMerchants: { merchantId: number; name: string; totalSales: number; totalVat: number }[];
  monthlyStats: { month: string; revenue: number; vat: number }[];
}

function formatCurrency(amount: number): string {
  return `ETB ${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatCompactCurrency(amount: number): string {
  if (amount >= 1000000) {
    return `ETB ${(amount / 1000000).toFixed(1)}M`;
  }
  if (amount >= 1000) {
    return `ETB ${(amount / 1000).toFixed(1)}K`;
  }
  return `ETB ${amount.toFixed(0)}`;
}

export default function GovDashboardPage() {
  const { t } = useLanguage();
  const { data: stats, isLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/gov/stats"],
  });

  if (isLoading) {
    return (
      <div className="flex min-h-screen bg-background">
        <Sidebar role="gov" />
        <main className="flex-1 md:ml-64 p-4 md:p-8 pb-20 md:pb-8 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </main>
        <BottomNav role="gov" />
      </div>
    );
  }

  const statCards = [
    {
      titleKey: "total_vat_collected",
      value: formatCurrency(stats?.totalVatCollected || 0),
      icon: DollarSign,
      trend: "+12.5%",
      trendUp: true,
      descKey: "alltime_vat_revenue",
      color: "bg-primary/10 text-primary",
    },
    {
      titleKey: "registered_merchants",
      value: stats?.totalMerchants || 0,
      icon: Building2,
      trend: `${stats?.activeMerchants || 0} ${t("active")}`,
      trendUp: true,
      descKey: "vat_registered_businesses",
      color: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    },
    {
      titleKey: "total_transactions",
      value: stats?.totalSales?.toLocaleString() || 0,
      icon: Receipt,
      trend: "+8.2%",
      trendUp: true,
      descKey: "completed_sales",
      color: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
    },
    {
      titleKey: "total_revenue",
      value: formatCompactCurrency(stats?.totalRevenue || 0),
      icon: TrendingUp,
      trend: "+15.3%",
      trendUp: true,
      descKey: "gross_merchant_sales",
      color: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    },
  ];

  const todayCards = [
    {
      titleKey: "todays_sales",
      value: stats?.todaySales || 0,
      icon: Calendar,
      descKey: "transactions_today",
    },
    {
      titleKey: "todays_revenue",
      value: formatCurrency(stats?.todayRevenue || 0),
      icon: TrendingUp,
      descKey: "revenue_today",
    },
    {
      titleKey: "todays_vat",
      value: formatCurrency(stats?.todayVat || 0),
      icon: DollarSign,
      descKey: "vat_collected_today",
    },
  ];

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar role="gov" />
      
      <main className="flex-1 md:ml-64 p-4 md:p-8 pb-20 md:pb-8 overflow-y-auto">
        <header className="mb-8">
          <h1 className="text-3xl font-display font-bold text-foreground" data-testid="text-dashboard-title">
            {t("gov_dashboard")}
          </h1>
          <p className="text-muted-foreground">{t("gov_overview")}</p>
        </header>

        {/* Main Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {statCards.map((stat, index) => (
            <Card key={index} data-testid={`card-stat-${index}`}>
              <CardContent className="p-6">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <p className="text-sm text-muted-foreground mb-1">{t(stat.titleKey)}</p>
                    <p className="text-2xl font-bold text-foreground">{stat.value}</p>
                    <div className="flex items-center gap-2 mt-2">
                      <Badge variant="secondary" className="text-xs">
                        {stat.trendUp ? (
                          <ArrowUpRight className="w-3 h-3 mr-1" />
                        ) : (
                          <ArrowDownRight className="w-3 h-3 mr-1" />
                        )}
                        {stat.trend}
                      </Badge>
                    </div>
                  </div>
                  <div className={`p-3 rounded-xl ${stat.color}`}>
                    <stat.icon className="w-5 h-5" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Today's Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          {todayCards.map((stat, index) => (
            <Card key={index} data-testid={`card-today-${index}`}>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-secondary">
                    <stat.icon className="w-4 h-4 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">{t(stat.titleKey)}</p>
                    <p className="text-lg font-semibold">{stat.value}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Monthly Revenue & VAT Chart */}
          <Card data-testid="card-monthly-chart">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">{t("monthly_vat_collection")}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats?.monthlyStats || []}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="month" className="text-xs" />
                    <YAxis 
                      tickFormatter={(value) => `${(value / 1000).toFixed(0)}K`}
                      className="text-xs" 
                    />
                    <Tooltip 
                      formatter={(value: number) => formatCurrency(value)}
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px'
                      }}
                    />
                    <Bar dataKey="vat" name="VAT" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Revenue Trend */}
          <Card data-testid="card-revenue-chart">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">{t("revenue_trend")}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={stats?.monthlyStats || []}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="month" className="text-xs" />
                    <YAxis 
                      tickFormatter={(value) => `${(value / 1000).toFixed(0)}K`}
                      className="text-xs" 
                    />
                    <Tooltip 
                      formatter={(value: number) => formatCurrency(value)}
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px'
                      }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="revenue" 
                      name="Revenue"
                      stroke="hsl(var(--primary))" 
                      strokeWidth={2}
                      dot={{ fill: 'hsl(var(--primary))' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Bottom Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Top Merchants by VAT */}
          <Card data-testid="card-top-merchants">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">{t("top_merchants_by_vat")}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {(stats?.topMerchants || []).length === 0 ? (
                  <p className="text-muted-foreground text-sm text-center py-4">{t("no_merchant_data")}</p>
                ) : (
                  stats?.topMerchants.map((merchant, index) => (
                    <div key={merchant.merchantId} className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center text-sm font-semibold">
                          {index + 1}
                        </div>
                        <div>
                          <p className="font-medium text-sm">{merchant.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatCurrency(merchant.totalSales)}
                          </p>
                        </div>
                      </div>
                      <Badge variant="outline" data-testid={`badge-merchant-vat-${merchant.merchantId}`}>
                        {formatCurrency(merchant.totalVat)} VAT
                      </Badge>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          {/* Recent Transactions */}
          <Card data-testid="card-recent-sales">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">{t("recent_transactions")}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {(stats?.recentSales || []).length === 0 ? (
                  <p className="text-muted-foreground text-sm text-center py-4">{t("no_transactions")}</p>
                ) : (
                  stats?.recentSales.slice(0, 5).map((sale: any) => (
                    <div key={sale.id} className="flex items-center justify-between gap-4 py-2 border-b border-border last:border-0">
                      <div>
                        <p className="font-medium text-sm">{sale.receiptNo}</p>
                        <p className="text-xs text-muted-foreground">{sale.merchantName}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-sm">{formatCurrency(Number(sale.total))}</p>
                        <Badge 
                          variant={sale.status === "paid" ? "default" : "secondary"}
                          className="text-xs"
                        >
                          {sale.status}
                        </Badge>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      <BottomNav role="gov" />
    </div>
  );
}
