import { useState } from "react";
import { Sidebar } from "@/components/Sidebar";
import { BottomNav } from "@/components/BottomNav";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Search, Calendar, Building2, Phone, FileText, TrendingUp, TrendingDown, Minus, Loader2, AlertCircle } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { useQuery } from "@tanstack/react-query";

type VatSummary = {
  merchant: {
    id: number;
    businessName: string;
    tin: string;
    phone: string;
    email?: string | null;
    address?: string | null;
    city?: string | null;
    region?: string | null;
    status?: string | null;
    vatRate?: string | null;
    subscriptionTier?: string | null;
  };
  totalVatCollected: number;
  totalPurchases: number;
  totalSales: number;
  balance: number;
  balanceType: "surplus" | "deficit" | "neutral";
  salesCount: number;
};

export default function GovReportsPage() {
  const { t } = useLanguage();
  const [searchType, setSearchType] = useState<"phone" | "tin">("phone");
  const [searchValue, setSearchValue] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [searchParams, setSearchParams] = useState<{
    phone?: string;
    tin?: string;
    startDate?: string;
    endDate?: string;
  } | null>(null);

  const buildQueryUrl = () => {
    if (!searchParams) return "/api/gov/vat-lookup";
    const params = new URLSearchParams();
    if (searchParams.phone) params.set("phone", searchParams.phone);
    if (searchParams.tin) params.set("tin", searchParams.tin);
    if (searchParams.startDate) params.set("startDate", searchParams.startDate);
    if (searchParams.endDate) params.set("endDate", searchParams.endDate);
    return `/api/gov/vat-lookup?${params.toString()}`;
  };

  const { data: vatSummary, isLoading, error, isFetching } = useQuery<VatSummary>({
    queryKey: [buildQueryUrl()],
    enabled: !!searchParams,
  });

  const handleSearch = () => {
    if (!searchValue.trim()) return;
    
    const params: { phone?: string; tin?: string; startDate?: string; endDate?: string } = {};
    
    if (searchType === "phone") {
      params.phone = searchValue.trim();
    } else {
      params.tin = searchValue.trim();
    }
    
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    
    setSearchParams(params);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch();
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-ET", {
      style: "currency",
      currency: "ETB",
      minimumFractionDigits: 2,
    }).format(amount);
  };

  const getBalanceIcon = (type: string) => {
    switch (type) {
      case "surplus":
        return <TrendingUp className="w-5 h-5 text-green-500" />;
      case "deficit":
        return <TrendingDown className="w-5 h-5 text-red-500" />;
      default:
        return <Minus className="w-5 h-5 text-muted-foreground" />;
    }
  };

  const getBalanceBadge = (type: string) => {
    switch (type) {
      case "surplus":
        return <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">Income Exceeds Costs</Badge>;
      case "deficit":
        return <Badge className="bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200">Costs Exceed Income</Badge>;
      default:
        return <Badge variant="secondary">Balanced</Badge>;
    }
  };

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-background">
      <Sidebar role="gov" />
      
      <main className="flex-1 p-4 md:p-6 pb-20 md:pb-6 overflow-auto">
        <div className="max-w-4xl mx-auto space-y-6">
          <div>
            <h1 className="text-2xl font-bold" data-testid="text-page-title">VAT Reports</h1>
            <p className="text-muted-foreground">Search merchant VAT collection and financial summary</p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Search className="w-5 h-5" />
                Merchant Lookup
              </CardTitle>
              <CardDescription>
                Search by phone number or TIN to view VAT collection details
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <Button
                  variant={searchType === "phone" ? "default" : "outline"}
                  onClick={() => setSearchType("phone")}
                  size="sm"
                  data-testid="button-search-phone"
                >
                  <Phone className="w-4 h-4 mr-2" />
                  Phone Number
                </Button>
                <Button
                  variant={searchType === "tin" ? "default" : "outline"}
                  onClick={() => setSearchType("tin")}
                  size="sm"
                  data-testid="button-search-tin"
                >
                  <FileText className="w-4 h-4 mr-2" />
                  TIN Number
                </Button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="sm:col-span-2">
                  <Label htmlFor="search-value">
                    {searchType === "phone" ? "Phone Number" : "TIN Number"}
                  </Label>
                  <Input
                    id="search-value"
                    placeholder={searchType === "phone" ? "e.g., +251911234567" : "e.g., 1234567890"}
                    value={searchValue}
                    onChange={(e) => setSearchValue(e.target.value)}
                    onKeyDown={handleKeyDown}
                    data-testid="input-search-value"
                  />
                </div>
                <div>
                  <Label htmlFor="start-date">From Date</Label>
                  <Input
                    id="start-date"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    data-testid="input-start-date"
                  />
                </div>
                <div>
                  <Label htmlFor="end-date">To Date</Label>
                  <Input
                    id="end-date"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    data-testid="input-end-date"
                  />
                </div>
              </div>

              <Button 
                onClick={handleSearch} 
                disabled={!searchValue.trim() || isFetching}
                className="w-full sm:w-auto"
                data-testid="button-search"
              >
                {isFetching ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Search className="w-4 h-4 mr-2" />
                )}
                Search
              </Button>
            </CardContent>
          </Card>

          {error && (
            <Card className="border-destructive">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 text-destructive">
                  <AlertCircle className="w-5 h-5" />
                  <p>No merchant found with the provided {searchType === "phone" ? "phone number" : "TIN"}. Please check and try again.</p>
                </div>
              </CardContent>
            </Card>
          )}

          {vatSummary && (
            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-primary/10 rounded-lg">
                        <Building2 className="w-6 h-6 text-primary" />
                      </div>
                      <div>
                        <CardTitle data-testid="text-merchant-name">{vatSummary.merchant.businessName}</CardTitle>
                        <CardDescription>TIN: {vatSummary.merchant.tin}</CardDescription>
                      </div>
                    </div>
                    {vatSummary.merchant.status && (
                      <Badge variant={vatSummary.merchant.status === "active" ? "default" : "secondary"}>
                        {vatSummary.merchant.status}
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 text-sm">
                    <div>
                      <span className="text-muted-foreground">Phone:</span>
                      <span className="ml-2 font-medium" data-testid="text-merchant-phone">{vatSummary.merchant.phone}</span>
                    </div>
                    {vatSummary.merchant.email && (
                      <div>
                        <span className="text-muted-foreground">Email:</span>
                        <span className="ml-2 font-medium">{vatSummary.merchant.email}</span>
                      </div>
                    )}
                    {vatSummary.merchant.address && (
                      <div>
                        <span className="text-muted-foreground">Address:</span>
                        <span className="ml-2 font-medium">{vatSummary.merchant.address}</span>
                      </div>
                    )}
                    {vatSummary.merchant.city && (
                      <div>
                        <span className="text-muted-foreground">City:</span>
                        <span className="ml-2 font-medium">{vatSummary.merchant.city}</span>
                      </div>
                    )}
                    {vatSummary.merchant.region && (
                      <div>
                        <span className="text-muted-foreground">Region:</span>
                        <span className="ml-2 font-medium">{vatSummary.merchant.region}</span>
                      </div>
                    )}
                    <div>
                      <span className="text-muted-foreground">VAT Rate:</span>
                      <span className="ml-2 font-medium">{Number(vatSummary.merchant.vatRate || 0.15) * 100}%</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Total VAT Collected</CardDescription>
                    <CardTitle className="text-2xl text-primary" data-testid="text-vat-collected">
                      {formatCurrency(vatSummary.totalVatCollected)}
                    </CardTitle>
                  </CardHeader>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Total Purchases (Subtotal)</CardDescription>
                    <CardTitle className="text-2xl" data-testid="text-total-purchases">
                      {formatCurrency(vatSummary.totalPurchases)}
                    </CardTitle>
                  </CardHeader>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Total Sales (Inc. VAT)</CardDescription>
                    <CardTitle className="text-2xl" data-testid="text-total-sales">
                      {formatCurrency(vatSummary.totalSales)}
                    </CardTitle>
                  </CardHeader>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Number of Sales</CardDescription>
                    <CardTitle className="text-2xl" data-testid="text-sales-count">
                      {vatSummary.salesCount}
                    </CardTitle>
                  </CardHeader>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    Balance Analysis
                    {getBalanceIcon(vatSummary.balanceType)}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Balance (Revenue - Costs)</p>
                      <p className={`text-2xl font-bold ${
                        vatSummary.balanceType === "surplus" 
                          ? "text-green-600 dark:text-green-400" 
                          : vatSummary.balanceType === "deficit" 
                            ? "text-red-600 dark:text-red-400" 
                            : ""
                      }`} data-testid="text-balance">
                        {formatCurrency(vatSummary.balance)}
                      </p>
                    </div>
                    {getBalanceBadge(vatSummary.balanceType)}
                  </div>
                  
                  <div className="pt-4 border-t space-y-2 text-sm text-muted-foreground">
                    <p>
                      <strong>Summary:</strong> This merchant has collected{" "}
                      <span className="text-foreground font-medium">{formatCurrency(vatSummary.totalVatCollected)}</span>{" "}
                      in VAT from {vatSummary.salesCount} transaction(s).
                    </p>
                    {vatSummary.balanceType === "surplus" && (
                      <p className="text-green-600 dark:text-green-400">
                        The merchant&apos;s total revenue exceeds the base cost of goods, indicating healthy VAT collection.
                      </p>
                    )}
                    {vatSummary.balanceType === "deficit" && (
                      <p className="text-red-600 dark:text-red-400">
                        Warning: The merchant&apos;s costs appear to exceed revenue. This may require further investigation.
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {!searchParams && !vatSummary && (
            <Card className="border-dashed">
              <CardContent className="pt-6">
                <div className="text-center text-muted-foreground py-8">
                  <Search className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p className="text-lg font-medium">Search for a Merchant</p>
                  <p className="text-sm">Enter a phone number or TIN to view VAT collection details</p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </main>

      <BottomNav role="gov" />
    </div>
  );
}
