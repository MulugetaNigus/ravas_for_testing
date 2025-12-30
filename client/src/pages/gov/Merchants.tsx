import { Sidebar } from "@/components/Sidebar";
import { BottomNav } from "@/components/BottomNav";
import { useMerchants, useCreateMerchant, useUpdateMerchant } from "@/hooks/use-merchants";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Plus, Search, Pencil, Building2, Phone, Check, X, AlertCircle, Loader2 } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { useToast } from "@/hooks/use-toast";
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
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type Merchant = {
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
  subscriptionAmount?: string | null;
  subscriptionPaid?: boolean | null;
  rejectionReason?: string | null;
};

export default function GovMerchantsPage() {
  const { t } = useLanguage();
  const { toast } = useToast();
  const { data: merchants, isLoading } = useMerchants();
  const { mutate: createMerchant, isPending: isCreating } = useCreateMerchant();
  const { mutate: updateMerchant, isPending: isUpdating } = useUpdateMerchant();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMerchant, setEditingMerchant] = useState<Merchant | null>(null);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [rejectingMerchant, setRejectingMerchant] = useState<Merchant | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [formData, setFormData] = useState({
    businessName: "",
    tin: "",
    phone: "",
    email: "",
    address: "",
  });

  const approveMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest("POST", `/api/merchants/${id}/approve`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/merchants"] });
      toast({ title: "Merchant Approved", description: "The merchant has been activated and notified via SMS." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to approve merchant", variant: "destructive" });
    }
  });

  const rejectMutation = useMutation({
    mutationFn: async ({ id, reason }: { id: number; reason: string }) => {
      const res = await apiRequest("POST", `/api/merchants/${id}/reject`, { reason });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/merchants"] });
      setRejectDialogOpen(false);
      setRejectingMerchant(null);
      setRejectionReason("");
      toast({ title: "Merchant Rejected", description: "The merchant has been notified via SMS." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to reject merchant", variant: "destructive" });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingMerchant) {
      updateMerchant({ id: editingMerchant.id, data: formData }, {
        onSuccess: () => {
          closeModal();
        }
      });
    } else {
      createMerchant(formData, {
        onSuccess: () => {
          closeModal();
        }
      });
    }
  };

  const openEditModal = (merchant: Merchant) => {
    setEditingMerchant(merchant);
    setFormData({
      businessName: merchant.businessName,
      tin: merchant.tin,
      phone: merchant.phone,
      email: merchant.email || "",
      address: merchant.address || "",
    });
    setIsModalOpen(true);
  };

  const openCreateModal = () => {
    setEditingMerchant(null);
    setFormData({ businessName: "", tin: "", phone: "", email: "", address: "" });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingMerchant(null);
    setFormData({ businessName: "", tin: "", phone: "", email: "", address: "" });
  };

  const openRejectDialog = (merchant: Merchant) => {
    setRejectingMerchant(merchant);
    setRejectionReason("");
    setRejectDialogOpen(true);
  };

  const handleReject = () => {
    if (rejectingMerchant) {
      rejectMutation.mutate({ id: rejectingMerchant.id, reason: rejectionReason });
    }
  };

  const getStatusBadge = (status: string | null | undefined) => {
    switch (status) {
      case "active":
        return <Badge variant="default" className="bg-green-500/10 text-green-600 border-green-500/20">Active</Badge>;
      case "pending":
        return <Badge variant="default" className="bg-yellow-500/10 text-yellow-600 border-yellow-500/20">Pending</Badge>;
      case "rejected":
        return <Badge variant="default" className="bg-red-500/10 text-red-600 border-red-500/20">Rejected</Badge>;
      case "suspended":
        return <Badge variant="default" className="bg-gray-500/10 text-gray-600 border-gray-500/20">Suspended</Badge>;
      default:
        return <Badge variant="secondary">{status || "Unknown"}</Badge>;
    }
  };

  const getTierBadge = (tier: string | null | undefined) => {
    switch (tier) {
      case "small":
        return <Badge variant="outline" className="text-xs">Small (100 ETB)</Badge>;
      case "medium":
        return <Badge variant="outline" className="text-xs">Medium (500 ETB)</Badge>;
      case "large":
        return <Badge variant="outline" className="text-xs">Large (1000 ETB)</Badge>;
      default:
        return null;
    }
  };

  const filteredMerchants = merchants?.filter((m: Merchant) => {
    if (activeTab === "all") return true;
    // Only show pending merchants who have paid their subscription
    if (activeTab === "pending") return m.status === "pending" && m.subscriptionPaid === true;
    if (activeTab === "active") return m.status === "active";
    if (activeTab === "rejected") return m.status === "rejected";
    return true;
  }) || [];

  // Only count pending merchants who have paid their subscription as ready for approval
  const pendingCount = merchants?.filter((m: Merchant) => m.status === "pending" && m.subscriptionPaid === true).length || 0;

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar role="gov" />
      
      <main className="flex-1 md:ml-64 p-4 md:p-8 pb-20 md:pb-8 overflow-y-auto">
        <header className="flex flex-wrap justify-between items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-display font-bold text-foreground">{t("merchant_registry")}</h1>
            <p className="text-muted-foreground">{t("manage_merchants")}</p>
          </div>
          <Button onClick={openCreateModal} data-testid="button-new-merchant">
            <Plus className="w-5 h-5 mr-2" />
            {t("new_merchant")}
          </Button>
        </header>

        {/* Tabs for filtering */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-6">
          <TabsList>
            <TabsTrigger value="all" data-testid="tab-all">All</TabsTrigger>
            <TabsTrigger value="pending" className="gap-2" data-testid="tab-pending">
              Awaiting Approval
              {pendingCount > 0 && (
                <span className="bg-yellow-500 text-white text-xs px-1.5 py-0.5 rounded-full">{pendingCount}</span>
              )}
            </TabsTrigger>
            <TabsTrigger value="active" data-testid="tab-active">Active</TabsTrigger>
            <TabsTrigger value="rejected" data-testid="tab-rejected">Rejected</TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Search */}
        <div className="flex gap-4 mb-6">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <input 
              placeholder={t("search_tin_name")} 
              className="w-full pl-10 pr-4 py-2.5 bg-card border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
              data-testid="input-search"
            />
          </div>
        </div>

        {/* Table */}
        <div className="bg-card rounded-2xl border border-border shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-secondary/50 border-b border-border">
                <tr>
                  <th className="px-6 py-4 font-semibold text-sm text-muted-foreground">{t("business_details")}</th>
                  <th className="px-6 py-4 font-semibold text-sm text-muted-foreground">{t("tin_contact")}</th>
                  <th className="px-6 py-4 font-semibold text-sm text-muted-foreground">Subscription</th>
                  <th className="px-6 py-4 font-semibold text-sm text-muted-foreground">{t("status")}</th>
                  <th className="px-6 py-4 font-semibold text-sm text-muted-foreground text-right">{t("actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {isLoading ? (
                  <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">{t("loading")}</td></tr>
                ) : filteredMerchants.length === 0 ? (
                  <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No merchants found</td></tr>
                ) : filteredMerchants.map((merchant: Merchant) => (
                  <tr key={merchant.id} className="hover:bg-secondary/20 transition-colors" data-testid={`row-merchant-${merchant.id}`}>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                          <Building2 className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="font-bold text-foreground">{merchant.businessName}</p>
                          <p className="text-xs text-muted-foreground">{merchant.city || "Addis Ababa"}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-mono text-sm font-medium">{merchant.tin}</p>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                        <Phone className="w-3 h-3" /> {merchant.phone}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1">
                        {getTierBadge(merchant.subscriptionTier)}
                        {merchant.subscriptionPaid ? (
                          <span className="text-xs text-green-600">Paid</span>
                        ) : (
                          <span className="text-xs text-yellow-600">Unpaid</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1">
                        {getStatusBadge(merchant.status)}
                        {merchant.status === "rejected" && merchant.rejectionReason && (
                          <span className="text-xs text-red-500 max-w-[150px] truncate" title={merchant.rejectionReason}>
                            {merchant.rejectionReason}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        {merchant.status === "pending" && (
                          <>
                            <Button 
                              size="sm" 
                              variant="default"
                              onClick={() => approveMutation.mutate(merchant.id)}
                              disabled={approveMutation.isPending}
                              className="gap-1 bg-green-600 hover:bg-green-700"
                              data-testid={`button-approve-${merchant.id}`}
                            >
                              {approveMutation.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
                              Approve
                            </Button>
                            <Button 
                              size="sm" 
                              variant="destructive"
                              onClick={() => openRejectDialog(merchant)}
                              data-testid={`button-reject-${merchant.id}`}
                            >
                              <X className="w-3 h-3 mr-1" />
                              Reject
                            </Button>
                          </>
                        )}
                        <Button 
                          size="icon"
                          variant="ghost"
                          onClick={() => openEditModal(merchant)}
                          data-testid={`button-edit-merchant-${merchant.id}`}
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* Rejection Reason Dialog */}
      <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-destructive" />
              Reject Merchant Application
            </DialogTitle>
            <DialogDescription>
              Please provide a reason for rejecting "{rejectingMerchant?.businessName}". This will be sent to the merchant via SMS.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="rejection-reason">Rejection Reason</Label>
              <Textarea
                id="rejection-reason"
                placeholder="Enter the reason for rejection..."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                rows={4}
                data-testid="input-rejection-reason"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectDialogOpen(false)} data-testid="button-cancel-reject">
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleReject}
              disabled={rejectMutation.isPending || !rejectionReason.trim()}
              data-testid="button-confirm-reject"
            >
              {rejectMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Rejecting...
                </>
              ) : (
                "Reject Application"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create/Edit Merchant Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in">
          <div className="bg-card w-full max-w-lg rounded-2xl p-8 shadow-2xl animate-enter mx-4">
            <h2 className="text-2xl font-bold font-display mb-6">
              {editingMerchant ? t("edit_business") : t("register_business")}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">{t("business_name")}</label>
                <input 
                  required
                  className="w-full px-4 py-2 rounded-xl border border-border bg-background focus:ring-2 focus:ring-primary/20 outline-none"
                  value={formData.businessName}
                  onChange={e => setFormData({...formData, businessName: e.target.value})}
                  data-testid="input-businessName"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">{t("tin_number")}</label>
                  <input 
                    required
                    className="w-full px-4 py-2 rounded-xl border border-border bg-background focus:ring-2 focus:ring-primary/20 outline-none"
                    value={formData.tin}
                    onChange={e => setFormData({...formData, tin: e.target.value})}
                    data-testid="input-tin"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">{t("phone")}</label>
                  <input 
                    required
                    className="w-full px-4 py-2 rounded-xl border border-border bg-background focus:ring-2 focus:ring-primary/20 outline-none"
                    value={formData.phone}
                    onChange={e => setFormData({...formData, phone: e.target.value})}
                    data-testid="input-phone"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{t("email")} ({t("tin_optional").toLowerCase()})</label>
                <input 
                  type="email"
                  className="w-full px-4 py-2 rounded-xl border border-border bg-background focus:ring-2 focus:ring-primary/20 outline-none"
                  value={formData.email}
                  onChange={e => setFormData({...formData, email: e.target.value})}
                  data-testid="input-email"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{t("address")}</label>
                <textarea 
                  className="w-full px-4 py-2 rounded-xl border border-border bg-background focus:ring-2 focus:ring-primary/20 outline-none"
                  rows={3}
                  value={formData.address}
                  onChange={e => setFormData({...formData, address: e.target.value})}
                  data-testid="input-address"
                />
              </div>

              <div className="flex justify-end gap-3 mt-8">
                <button 
                  type="button"
                  onClick={closeModal}
                  className="px-6 py-2 rounded-xl text-sm font-medium hover:bg-secondary"
                  data-testid="button-cancel"
                >
                  {t("cancel")}
                </button>
                <button 
                  type="submit"
                  disabled={isCreating || isUpdating}
                  className="px-6 py-2 rounded-xl text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 shadow-lg shadow-primary/20"
                  data-testid="button-submit"
                >
                  {isCreating || isUpdating 
                    ? (editingMerchant ? t("saving") : t("registering")) 
                    : (editingMerchant ? t("save_changes") : t("register_merchant"))}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      
      <BottomNav role="gov" />
    </div>
  );
}
