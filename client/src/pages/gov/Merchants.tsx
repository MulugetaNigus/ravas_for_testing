import { Sidebar } from "@/components/Sidebar";
import { BottomNav } from "@/components/BottomNav";
import { useMerchants, useCreateMerchant, useUpdateMerchant } from "@/hooks/use-merchants";
import { useState } from "react";
import { Plus, Search, Pencil, Building2, Phone } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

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
};

export default function GovMerchantsPage() {
  const { t } = useLanguage();
  const { data: merchants, isLoading } = useMerchants();
  const { mutate: createMerchant, isPending: isCreating } = useCreateMerchant();
  const { mutate: updateMerchant, isPending: isUpdating } = useUpdateMerchant();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMerchant, setEditingMerchant] = useState<Merchant | null>(null);
  const [formData, setFormData] = useState({
    businessName: "",
    tin: "",
    phone: "",
    email: "",
    address: "",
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

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar role="gov" />
      
      <main className="flex-1 md:ml-64 p-4 md:p-8 pb-20 md:pb-8 overflow-y-auto">
        <header className="flex flex-wrap justify-between items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-display font-bold text-foreground">{t("merchant_registry")}</h1>
            <p className="text-muted-foreground">{t("manage_merchants")}</p>
          </div>
          <button 
            onClick={openCreateModal}
            className="flex items-center gap-2 bg-primary text-primary-foreground px-6 py-3 rounded-xl font-semibold shadow-lg shadow-primary/25 hover:bg-primary/90 transition-all"
            data-testid="button-new-merchant"
          >
            <Plus className="w-5 h-5" />
            {t("new_merchant")}
          </button>
        </header>

        {/* Filters */}
        <div className="flex gap-4 mb-6">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <input 
              placeholder={t("search_tin_name")} 
              className="w-full pl-10 pr-4 py-2.5 bg-card border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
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
                  <th className="px-6 py-4 font-semibold text-sm text-muted-foreground">{t("status")}</th>
                  <th className="px-6 py-4 font-semibold text-sm text-muted-foreground">{t("vat_rate")}</th>
                  <th className="px-6 py-4 font-semibold text-sm text-muted-foreground text-right">{t("actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {isLoading ? (
                  <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">{t("loading")}</td></tr>
                ) : merchants?.map((merchant: any) => (
                  <tr key={merchant.id} className="hover:bg-secondary/20 transition-colors">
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
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        merchant.status === 'active' 
                          ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' 
                          : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400'
                      }`}>
                        {merchant.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-mono text-sm">
                      {Number(merchant.vatRate) * 100}%
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button 
                        onClick={() => openEditModal(merchant as Merchant)}
                        className="text-muted-foreground hover:text-primary p-2 hover:bg-secondary rounded-lg transition-colors"
                        data-testid={`button-edit-merchant-${merchant.id}`}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>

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
