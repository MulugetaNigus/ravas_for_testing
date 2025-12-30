import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { FileText, Filter, Calendar, ChevronLeft, ChevronRight, Loader2, Building2 } from "lucide-react";
import type { Merchant } from "@shared/schema";
import { Sidebar } from "@/components/Sidebar";
import { BottomNav } from "@/components/BottomNav";

interface AuditLog {
  id: number;
  actorId: string | null;
  actorName: string | null;
  merchantId: number | null;
  action: string;
  category: string;
  entityType: string | null;
  entityId: string | null;
  details: any;
  createdAt: string;
}

const categoryColors: Record<string, string> = {
  sale: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100",
  inventory: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-100",
  auth: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-100",
  approval: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-100",
  payment: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-100",
  system: "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-100",
  general: "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-100",
};

const categoryLabels: Record<string, string> = {
  sale: "Sale",
  inventory: "Inventory",
  auth: "Authentication",
  approval: "Approval",
  payment: "Payment",
  system: "System",
  general: "General",
};

export default function GovAuditLogs() {
  const [merchantId, setMerchantId] = useState<string>("all");
  const [category, setCategory] = useState<string>("all");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [page, setPage] = useState(0);
  const limit = 20;

  const { data: merchants } = useQuery<Merchant[]>({
    queryKey: ["/api/merchants"],
  });

  const buildQueryString = () => {
    const params = new URLSearchParams();
    if (merchantId && merchantId !== "all") {
      params.set("merchantId", merchantId);
    }
    if (category && category !== "all") {
      params.set("category", category);
    }
    if (startDate) {
      params.set("startDate", startDate);
    }
    if (endDate) {
      params.set("endDate", endDate);
    }
    params.set("limit", String(limit));
    params.set("offset", String(page * limit));
    return params.toString();
  };

  const { data, isLoading } = useQuery<{
    logs: AuditLog[];
    total: number;
    categories: string[];
  }>({
    queryKey: ["/api/gov/audit-logs", merchantId, category, startDate, endDate, page],
    queryFn: async () => {
      const res = await fetch(`/api/gov/audit-logs?${buildQueryString()}`);
      if (!res.ok) throw new Error("Failed to fetch audit logs");
      return res.json();
    },
  });

  const logs = data?.logs || [];
  const total = data?.total || 0;
  const totalPages = Math.ceil(total / limit);

  const getMerchantName = (id: number | null) => {
    if (!id) return "System";
    const merchant = merchants?.find((m) => m.id === id);
    return merchant?.businessName || `Merchant #${id}`;
  };

  const clearFilters = () => {
    setMerchantId("all");
    setCategory("all");
    setStartDate("");
    setEndDate("");
    setPage(0);
  };

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar role="gov" />
      
      <main className="flex-1 md:ml-64 p-4 md:p-8 pb-20 md:pb-8 overflow-y-auto">
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold" data-testid="text-page-title">System Audit Logs</h1>
              <p className="text-muted-foreground">Monitor all system activities across merchants</p>
            </div>
            <Badge variant="outline" className="w-fit">
              <FileText className="w-4 h-4 mr-1" />
              {total} Records
            </Badge>
          </div>

      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-lg flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div className="space-y-2">
              <Label htmlFor="merchant">Merchant</Label>
              <Select
                value={merchantId}
                onValueChange={(val) => {
                  setMerchantId(val);
                  setPage(0);
                }}
              >
                <SelectTrigger id="merchant" data-testid="select-merchant">
                  <Building2 className="w-4 h-4 mr-2" />
                  <SelectValue placeholder="All Merchants" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Merchants</SelectItem>
                  {merchants?.map((m) => (
                    <SelectItem key={m.id} value={String(m.id)}>
                      {m.businessName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="category">Category</Label>
              <Select
                value={category}
                onValueChange={(val) => {
                  setCategory(val);
                  setPage(0);
                }}
              >
                <SelectTrigger id="category" data-testid="select-category">
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="sale">Sales</SelectItem>
                  <SelectItem value="inventory">Inventory</SelectItem>
                  <SelectItem value="auth">Authentication</SelectItem>
                  <SelectItem value="approval">Approval</SelectItem>
                  <SelectItem value="payment">Payment</SelectItem>
                  <SelectItem value="system">System</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="startDate">From Date</Label>
              <div className="relative">
                <Calendar className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="startDate"
                  type="date"
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    setPage(0);
                  }}
                  className="pl-10"
                  data-testid="input-start-date"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="endDate">To Date</Label>
              <div className="relative">
                <Calendar className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="endDate"
                  type="date"
                  value={endDate}
                  onChange={(e) => {
                    setEndDate(e.target.value);
                    setPage(0);
                  }}
                  className="pl-10"
                  data-testid="input-end-date"
                />
              </div>
            </div>

            <div className="flex items-end">
              <Button
                variant="outline"
                onClick={clearFilters}
                className="w-full"
                data-testid="button-clear-filters"
              >
                Clear Filters
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
            </div>
          ) : logs.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No audit logs found</p>
              <p className="text-sm">Activities will appear here as they occur</p>
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date & Time</TableHead>
                    <TableHead>Merchant</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead>Actor</TableHead>
                    <TableHead>Details</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((log) => (
                    <TableRow key={log.id} data-testid={`row-audit-${log.id}`}>
                      <TableCell className="whitespace-nowrap">
                        {log.createdAt
                          ? format(new Date(log.createdAt), "MMM dd, yyyy HH:mm")
                          : "-"}
                      </TableCell>
                      <TableCell>{getMerchantName(log.merchantId)}</TableCell>
                      <TableCell>
                        <Badge
                          variant="secondary"
                          className={categoryColors[log.category] || categoryColors.general}
                        >
                          {categoryLabels[log.category] || log.category}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-medium">{log.action}</TableCell>
                      <TableCell>{log.actorName || log.actorId || "System"}</TableCell>
                      <TableCell className="max-w-xs truncate">
                        {log.entityType && log.entityId
                          ? `${log.entityType} #${log.entityId}`
                          : log.details
                            ? JSON.stringify(log.details).slice(0, 50)
                            : "-"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {totalPages > 1 && (
                <div className="flex items-center justify-between px-4 py-3 border-t">
                  <p className="text-sm text-muted-foreground">
                    Showing {page * limit + 1} to {Math.min((page + 1) * limit, total)} of{" "}
                    {total} entries
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => Math.max(0, p - 1))}
                      disabled={page === 0}
                      data-testid="button-prev-page"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </Button>
                    <span className="text-sm">
                      Page {page + 1} of {totalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                      disabled={page >= totalPages - 1}
                      data-testid="button-next-page"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
        </div>
      </main>

      <BottomNav role="gov" />
    </div>
  );
}
