import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { 
  LayoutDashboard, 
  LogOut,
  DollarSign,
  Users,
  RefreshCw,
  Building2,
  TrendingUp,
  Loader2
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";

type Merchant = {
  id: number;
  businessName: string;
  tin: string;
  phone: string;
  subscriptionTier?: string | null;
  subscriptionPaid?: boolean | null;
  subscriptionExpiresAt?: string | null;
  status?: string | null;
};

type SubscriptionStats = {
  totalIncome: number;
  incomeByTier: { tier: string; amount: number; count: number }[];
  usersByTier: { tier: string; count: number }[];
  totalUsers: number;
  recentPayments: any[];
};

const tierPrices = {
  small: 100,
  medium: 500,
  large: 1000,
};

const tierLabels = {
  small: "Small (100 ETB)",
  medium: "Medium (500 ETB)",
  large: "Large (1,000 ETB)",
};

function PlatformSidebar() {
  const [location] = useLocation();
  const { logout } = useAuth();

  const links = [
    { href: "/platform/dashboard", label: "Dashboard", icon: LayoutDashboard },
  ];

  return (
    <div className="hidden md:flex h-screen w-64 bg-card border-r border-border flex-col fixed left-0 top-0 z-20 shadow-xl">
      <div className="p-6 flex items-center justify-between border-b border-border/50">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground font-bold text-xl">
            P
          </div>
          <div>
            <h1 className="font-display font-bold text-lg leading-tight">RAVAS</h1>
            <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Platform</p>
          </div>
        </div>
        <LanguageSwitcher />
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {links.map((link) => {
          const isActive = location === link.href;
          const Icon = link.icon;
          
          return (
            <Link key={link.href} href={link.href}>
              <div
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group cursor-pointer",
                  isActive 
                    ? "bg-primary text-primary-foreground shadow-md shadow-primary/25" 
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}
              >
                <Icon className={cn("w-5 h-5", isActive ? "text-white" : "text-muted-foreground group-hover:text-primary")} />
                <span className="font-medium text-sm">{link.label}</span>
              </div>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-border/50">
        <button 
          onClick={() => logout()}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-destructive hover:bg-destructive/10 transition-colors"
          data-testid="button-logout"
        >
          <LogOut className="w-5 h-5" />
          <span className="font-medium text-sm">Logout</span>
        </button>
      </div>
    </div>
  );
}

export default function PlatformDashboard() {
  const { toast } = useToast();
  const [renewDialogOpen, setRenewDialogOpen] = useState(false);
  const [selectedMerchant, setSelectedMerchant] = useState<Merchant | null>(null);
  const [renewTier, setRenewTier] = useState<string>("small");
  const [renewAmount, setRenewAmount] = useState<string>("100");
  const [renewNotes, setRenewNotes] = useState<string>("");

  const { data: stats, isLoading: statsLoading } = useQuery<SubscriptionStats>({
    queryKey: ["/api/platform/stats"],
  });

  const { data: merchants, isLoading: merchantsLoading } = useQuery<Merchant[]>({
    queryKey: ["/api/platform/merchants"],
  });

  const renewMutation = useMutation({
    mutationFn: async (data: { merchantId: number; tier: string; amount: number; notes: string }) => {
      const res = await apiRequest("POST", "/api/platform/renew-subscription", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/platform/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/platform/merchants"] });
      setRenewDialogOpen(false);
      setSelectedMerchant(null);
      setRenewNotes("");
      toast({ title: "Subscription Renewed", description: "The subscription has been renewed successfully." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to renew subscription", variant: "destructive" });
    },
  });

  const handleOpenRenew = (merchant: Merchant) => {
    setSelectedMerchant(merchant);
    setRenewTier(merchant.subscriptionTier || "small");
    setRenewAmount(String(tierPrices[merchant.subscriptionTier as keyof typeof tierPrices] || 100));
    setRenewDialogOpen(true);
  };

  const handleTierChange = (tier: string) => {
    setRenewTier(tier);
    setRenewAmount(String(tierPrices[tier as keyof typeof tierPrices] || 100));
  };

  const handleRenew = () => {
    if (!selectedMerchant) return;
    renewMutation.mutate({
      merchantId: selectedMerchant.id,
      tier: renewTier,
      amount: Number(renewAmount),
      notes: renewNotes,
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-ET", {
      style: "decimal",
      minimumFractionDigits: 0,
    }).format(amount) + " ETB";
  };

  return (
    <div className="flex min-h-screen bg-background">
      <PlatformSidebar />
      
      <main className="flex-1 md:ml-64 p-4 md:p-8 pb-20 md:pb-8 overflow-y-auto">
        <header className="flex flex-wrap justify-between items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-display font-bold text-foreground">Platform Dashboard</h1>
            <p className="text-muted-foreground">Subscription income and user analytics</p>
          </div>
        </header>

        {statsLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <Card data-testid="card-total-income">
                <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Subscription Income</CardTitle>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{formatCurrency(stats?.totalIncome || 0)}</div>
                  <p className="text-xs text-muted-foreground">All subscription payments</p>
                </CardContent>
              </Card>

              <Card data-testid="card-total-users">
                <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Merchant Users</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats?.totalUsers || 0}</div>
                  <p className="text-xs text-muted-foreground">Owners and cashiers</p>
                </CardContent>
              </Card>

              <Card data-testid="card-active-merchants">
                <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Active Subscriptions</CardTitle>
                  <Building2 className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {(stats?.usersByTier || []).reduce((sum, t) => sum + t.count, 0)}
                  </div>
                  <p className="text-xs text-muted-foreground">Paid merchants</p>
                </CardContent>
              </Card>

              <Card data-testid="card-avg-income">
                <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Avg. Income/Merchant</CardTitle>
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {formatCurrency(
                      (stats?.usersByTier || []).reduce((sum, t) => sum + t.count, 0) > 0
                        ? Math.round((stats?.totalIncome || 0) / (stats?.usersByTier || []).reduce((sum, t) => sum + t.count, 0))
                        : 0
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">Average per subscription</p>
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              <Card data-testid="card-income-by-tier">
                <CardHeader>
                  <CardTitle>Income by Subscription Tier</CardTitle>
                  <CardDescription>Revenue breakdown by tier</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {(stats?.incomeByTier || []).map((tier) => (
                      <div key={tier.tier} className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className={cn(
                            "w-3 h-3 rounded-full",
                            tier.tier === "small" ? "bg-green-500" :
                            tier.tier === "medium" ? "bg-blue-500" : "bg-purple-500"
                          )} />
                          <span className="font-medium capitalize">{tier.tier}</span>
                          <Badge variant="outline" className="text-xs">{tier.count} payments</Badge>
                        </div>
                        <span className="font-bold">{formatCurrency(tier.amount)}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card data-testid="card-users-by-tier">
                <CardHeader>
                  <CardTitle>Merchants by Subscription Tier</CardTitle>
                  <CardDescription>Current active subscriptions</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {(stats?.usersByTier || []).map((tier) => (
                      <div key={tier.tier} className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className={cn(
                            "w-3 h-3 rounded-full",
                            tier.tier === "small" ? "bg-green-500" :
                            tier.tier === "medium" ? "bg-blue-500" : "bg-purple-500"
                          )} />
                          <span className="font-medium capitalize">{tier.tier}</span>
                          <span className="text-muted-foreground text-sm">
                            ({tierPrices[tier.tier as keyof typeof tierPrices]} ETB/year)
                          </span>
                        </div>
                        <span className="font-bold">{tier.count} merchants</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card data-testid="card-merchant-renewals">
              <CardHeader>
                <CardTitle>Manual Subscription Renewal</CardTitle>
                <CardDescription>Collect cash payments and renew merchant subscriptions</CardDescription>
              </CardHeader>
              <CardContent>
                {merchantsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin text-primary" />
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead className="bg-secondary/50 border-b border-border">
                        <tr>
                          <th className="px-4 py-3 font-semibold text-sm text-muted-foreground">Business</th>
                          <th className="px-4 py-3 font-semibold text-sm text-muted-foreground">TIN</th>
                          <th className="px-4 py-3 font-semibold text-sm text-muted-foreground">Tier</th>
                          <th className="px-4 py-3 font-semibold text-sm text-muted-foreground">Status</th>
                          <th className="px-4 py-3 font-semibold text-sm text-muted-foreground text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {(merchants || []).map((merchant) => (
                          <tr key={merchant.id} data-testid={`row-merchant-${merchant.id}`}>
                            <td className="px-4 py-3">
                              <div className="font-medium">{merchant.businessName}</div>
                              <div className="text-sm text-muted-foreground">{merchant.phone}</div>
                            </td>
                            <td className="px-4 py-3 font-mono text-sm">{merchant.tin}</td>
                            <td className="px-4 py-3">
                              <Badge variant="outline" className="capitalize">
                                {merchant.subscriptionTier || "small"}
                              </Badge>
                            </td>
                            <td className="px-4 py-3">
                              {merchant.subscriptionPaid ? (
                                <Badge className="bg-green-500/10 text-green-600 border-green-500/20">
                                  Paid
                                </Badge>
                              ) : (
                                <Badge className="bg-yellow-500/10 text-yellow-600 border-yellow-500/20">
                                  Unpaid
                                </Badge>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <Button 
                                size="sm" 
                                variant="outline"
                                onClick={() => handleOpenRenew(merchant)}
                                data-testid={`button-renew-${merchant.id}`}
                              >
                                <RefreshCw className="w-4 h-4 mr-1" />
                                Renew
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </main>

      <Dialog open={renewDialogOpen} onOpenChange={setRenewDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Renew Subscription</DialogTitle>
            <DialogDescription>
              Record a cash payment and renew subscription for {selectedMerchant?.businessName}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Subscription Tier</Label>
              <Select value={renewTier} onValueChange={handleTierChange}>
                <SelectTrigger data-testid="select-tier">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="small">{tierLabels.small}</SelectItem>
                  <SelectItem value="medium">{tierLabels.medium}</SelectItem>
                  <SelectItem value="large">{tierLabels.large}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Amount Collected (ETB)</Label>
              <Input 
                type="number" 
                value={renewAmount} 
                onChange={(e) => setRenewAmount(e.target.value)}
                data-testid="input-amount"
              />
            </div>

            <div className="space-y-2">
              <Label>Notes (optional)</Label>
              <Textarea 
                placeholder="Any additional notes about this payment..."
                value={renewNotes}
                onChange={(e) => setRenewNotes(e.target.value)}
                data-testid="input-notes"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setRenewDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleRenew} 
              disabled={renewMutation.isPending}
              data-testid="button-confirm-renew"
            >
              {renewMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Confirm Renewal
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
