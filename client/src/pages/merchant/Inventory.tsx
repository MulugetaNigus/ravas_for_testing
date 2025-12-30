import { Sidebar } from "@/components/Sidebar";
import { BottomNav } from "@/components/BottomNav";
import { useItems, useCreateItem, useDeleteItem } from "@/hooks/use-items";
import { useCategories, useCreateCategory, useDeleteCategory } from "@/hooks/use-categories";
import { useState } from "react";
import { 
  Plus, Search, Package, Wrench, Trash2, X, Tag, 
  FolderPlus
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";

interface ItemForm {
  name: string;
  type: "product" | "service";
  price: string;
  vatRate: string;
  stockQty: string;
  categoryId: string;
}

const defaultItemForm: ItemForm = {
  name: "",
  type: "product",
  price: "",
  vatRate: "0.15",
  stockQty: "1",
  categoryId: "",
};

const categoryColors = [
  "#617be7", "#22c55e", "#f59e0b", "#ef4444", "#8b5cf6", 
  "#06b6d4", "#ec4899", "#84cc16"
];

export default function InventoryPage() {
  const { t } = useLanguage();
  const merchantId = 1;
  const { data: items, isLoading: itemsLoading } = useItems(merchantId);
  const { data: categories, isLoading: catsLoading } = useCategories(merchantId);
  const { mutate: createItem, isPending: isCreatingItem } = useCreateItem();
  const { mutate: deleteItem } = useDeleteItem();
  const { mutate: createCategory, isPending: isCreatingCat } = useCreateCategory();
  const { mutate: deleteCategory } = useDeleteCategory();
  const { toast } = useToast();

  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState<number | null>(null);
  const [filterType, setFilterType] = useState<"all" | "product" | "service">("all");
  const [showItemModal, setShowItemModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [itemForm, setItemForm] = useState<ItemForm>(defaultItemForm);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryColor, setNewCategoryColor] = useState(categoryColors[0]);

  const filteredItems = items?.filter((item: any) => {
    const matchesSearch = item.name.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = filterCategory === null || item.categoryId === filterCategory;
    const matchesType = filterType === "all" || item.type === filterType;
    return matchesSearch && matchesCategory && matchesType;
  });

  const handleCreateItem = () => {
    if (!itemForm.name.trim() || !itemForm.price) {
      toast({ title: t("error"), description: `${t("name")} ${t("price")}`, variant: "destructive" });
      return;
    }

    createItem({
      merchantId,
      name: itemForm.name.trim(),
      type: itemForm.type,
      price: itemForm.price,
      vatRate: itemForm.vatRate,
      stockEnabled: itemForm.type === "product",
      stockQty: itemForm.type === "product" ? parseInt(itemForm.stockQty) || 1 : 0,
      categoryId: itemForm.categoryId ? parseInt(itemForm.categoryId) : null,
      isActive: true,
    }, {
      onSuccess: () => {
        setItemForm(defaultItemForm);
        setShowItemModal(false);
      }
    });
  };

  const handleCreateCategory = () => {
    if (!newCategoryName.trim()) {
      toast({ title: t("error"), description: t("category_name"), variant: "destructive" });
      return;
    }

    createCategory({
      merchantId,
      name: newCategoryName.trim(),
      color: newCategoryColor,
    }, {
      onSuccess: () => {
        setNewCategoryName("");
        setShowCategoryModal(false);
      }
    });
  };

  const getCategoryById = (id: number) => categories?.find((c: any) => c.id === id);

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar role="merchant" />
      
      <main className="flex-1 md:ml-64 pb-20 md:pb-8">
        {/* Header */}
        <header className="sticky top-0 z-10 bg-background/80 backdrop-blur-md border-b border-border px-4 md:px-8 py-4 md:py-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-xl md:text-2xl font-display font-bold">{t("inventory")}</h1>
              <p className="text-sm text-muted-foreground">{t("manage_inventory")}</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setShowCategoryModal(true)}
                data-testid="button-add-category"
                className="flex items-center gap-1.5 px-3 py-2 bg-secondary text-secondary-foreground hover:bg-secondary/80 rounded-xl text-sm font-medium transition-all"
              >
                <FolderPlus className="w-4 h-4" />
                <span className="hidden sm:inline">{t("category")}</span>
              </button>
              <button
                onClick={() => setShowItemModal(true)}
                data-testid="button-add-item"
                className="flex items-center gap-1.5 px-4 py-2 bg-primary text-primary-foreground hover:bg-primary/90 rounded-xl text-sm font-medium shadow-lg shadow-primary/20 transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>{t("add_item")}</span>
              </button>
            </div>
          </div>

          {/* Filters */}
          <div className="flex flex-col md:flex-row gap-3 mt-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <input 
                placeholder={t("search_inventory")} 
                className="w-full pl-10 pr-4 py-2.5 bg-secondary/50 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                data-testid="input-search-inventory"
              />
            </div>
            
            <div className="flex gap-2 overflow-x-auto scrollbar-hide">
              <button
                onClick={() => setFilterType("all")}
                className={cn(
                  "px-3 py-2 rounded-xl text-sm font-medium transition-all whitespace-nowrap",
                  filterType === "all" ? "bg-primary text-primary-foreground" : "bg-secondary"
                )}
              >
                {t("all")}
              </button>
              <button
                onClick={() => setFilterType("product")}
                className={cn(
                  "px-3 py-2 rounded-xl text-sm font-medium transition-all whitespace-nowrap flex items-center gap-1",
                  filterType === "product" ? "bg-primary text-primary-foreground" : "bg-secondary"
                )}
              >
                <Package className="w-3.5 h-3.5" /> {t("products")}
              </button>
              <button
                onClick={() => setFilterType("service")}
                className={cn(
                  "px-3 py-2 rounded-xl text-sm font-medium transition-all whitespace-nowrap flex items-center gap-1",
                  filterType === "service" ? "bg-primary text-primary-foreground" : "bg-secondary"
                )}
              >
                <Wrench className="w-3.5 h-3.5" /> {t("services")}
              </button>
            </div>
          </div>

          {/* Category Pills */}
          {categories && categories.length > 0 && (
            <div className="flex gap-2 mt-3 overflow-x-auto scrollbar-hide pb-1">
              <button
                onClick={() => setFilterCategory(null)}
                className={cn(
                  "px-3 py-1.5 rounded-full text-xs font-medium transition-all whitespace-nowrap",
                  filterCategory === null ? "bg-foreground text-background" : "bg-secondary"
                )}
              >
                {t("all_categories")}
              </button>
              {categories.map((cat: any) => (
                <button
                  key={cat.id}
                  onClick={() => setFilterCategory(cat.id)}
                  className={cn(
                    "px-3 py-1.5 rounded-full text-xs font-medium transition-all whitespace-nowrap flex items-center gap-1.5",
                    filterCategory === cat.id ? "bg-foreground text-background" : "bg-secondary"
                  )}
                >
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: cat.color }} />
                  {cat.name}
                </button>
              ))}
            </div>
          )}
        </header>

        {/* Items Grid */}
        <div className="p-4 md:p-8">
          {itemsLoading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
            </div>
          ) : filteredItems && filteredItems.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredItems.map((item: any) => {
                const category = item.categoryId ? getCategoryById(item.categoryId) : null;
                return (
                  <div
                    key={item.id}
                    data-testid={`card-inventory-item-${item.id}`}
                    className="bg-card p-4 rounded-xl border border-border shadow-sm hover:shadow-md transition-all group"
                  >
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex items-center gap-2">
                        <div className={cn(
                          "w-10 h-10 rounded-lg flex items-center justify-center",
                          item.type === "product" ? "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400" : "bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400"
                        )}>
                          {item.type === "product" ? <Package className="w-5 h-5" /> : <Wrench className="w-5 h-5" />}
                        </div>
                        {category && (
                          <span 
                            className="px-2 py-0.5 rounded-full text-[10px] font-medium text-white"
                            style={{ backgroundColor: category.color || "#617be7" }}
                          >
                            {category.name}
                          </span>
                        )}
                      </div>
                      <button
                        onClick={() => deleteItem(item.id)}
                        className="p-1.5 hover:bg-destructive/10 text-muted-foreground hover:text-destructive rounded-lg opacity-0 group-hover:opacity-100 transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    
                    <h3 className="font-bold text-foreground mb-1">{item.name}</h3>
                    <p className="text-lg font-bold text-primary">ETB {Number(item.price).toLocaleString()}</p>
                    
                    <div className="flex items-center justify-between mt-3 pt-3 border-t border-border text-xs text-muted-foreground">
                      <span>{t("vat")}: {(Number(item.vatRate) * 100).toFixed(0)}%</span>
                      {item.type === "product" && (
                        <span className={cn(
                          "font-medium",
                          item.stockQty <= 5 ? "text-amber-600" : "text-green-600"
                        )}>
                          {t("stock")}: {item.stockQty}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
              <Package className="w-16 h-16 mb-4 opacity-30" />
              <p className="text-lg font-medium">{t("no_items_found")}</p>
              <p className="text-sm">{t("add_first_item")}</p>
            </div>
          )}
        </div>
      </main>

      {/* Add Item Modal */}
      {showItemModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end md:items-center justify-center" onClick={() => setShowItemModal(false)}>
          <div 
            className="bg-card w-full md:max-w-lg rounded-t-3xl md:rounded-3xl p-6 shadow-2xl border-t md:border border-border animate-slide-up max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold font-display">{t("add_new_item")}</h2>
              <button onClick={() => setShowItemModal(false)} className="p-2 hover:bg-secondary rounded-full">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Type Selection */}
            <div className="grid grid-cols-2 gap-3 mb-5">
              <button
                type="button"
                onClick={() => setItemForm({...itemForm, type: "product"})}
                className={cn(
                  "p-4 rounded-xl border-2 flex flex-col items-center gap-2 transition-all",
                  itemForm.type === "product" 
                    ? "border-primary bg-primary/5 text-primary" 
                    : "border-border hover:border-primary/50"
                )}
              >
                <Package className="w-6 h-6" />
                <span className="font-medium">{t("product")}</span>
                <span className="text-xs text-muted-foreground">{t("physical_goods")}</span>
              </button>
              <button
                type="button"
                onClick={() => setItemForm({...itemForm, type: "service"})}
                className={cn(
                  "p-4 rounded-xl border-2 flex flex-col items-center gap-2 transition-all",
                  itemForm.type === "service" 
                    ? "border-primary bg-primary/5 text-primary" 
                    : "border-border hover:border-primary/50"
                )}
              >
                <Wrench className="w-6 h-6" />
                <span className="font-medium">{t("service")}</span>
                <span className="text-xs text-muted-foreground">{t("no_inventory")}</span>
              </button>
            </div>

            {/* Name */}
            <div className="mb-4">
              <label className="block text-sm font-medium mb-1.5">{t("name")}</label>
              <input
                type="text"
                placeholder="e.g. iPhone 15 Pro"
                value={itemForm.name}
                onChange={(e) => setItemForm({...itemForm, name: e.target.value})}
                data-testid="input-item-name"
                className="w-full px-4 py-3 bg-secondary/50 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            {/* Category */}
            <div className="mb-4">
              <label className="block text-sm font-medium mb-1.5">{t("category")} ({t("tin_optional").toLowerCase()})</label>
              <select
                value={itemForm.categoryId}
                onChange={(e) => setItemForm({...itemForm, categoryId: e.target.value})}
                data-testid="select-item-category"
                className="w-full px-4 py-3 bg-secondary/50 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="">{t("all_categories")}</option>
                {categories?.map((cat: any) => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>

            {/* Price and VAT */}
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div>
                <label className="block text-sm font-medium mb-1.5">{t("price")} (ETB)</label>
                <input
                  type="number"
                  placeholder="0.00"
                  value={itemForm.price}
                  onChange={(e) => setItemForm({...itemForm, price: e.target.value})}
                  data-testid="input-item-price"
                  className="w-full px-4 py-3 bg-secondary/50 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5">{t("vat_rate")}</label>
                <select
                  value={itemForm.vatRate}
                  onChange={(e) => setItemForm({...itemForm, vatRate: e.target.value})}
                  className="w-full px-4 py-3 bg-secondary/50 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="0.15">15%</option>
                  <option value="0.10">10%</option>
                  <option value="0.05">5%</option>
                  <option value="0">0%</option>
                </select>
              </div>
            </div>

            {/* Stock (only for products) */}
            {itemForm.type === "product" && (
              <div className="mb-6">
                <label className="block text-sm font-medium mb-1.5">{t("initial_stock")}</label>
                <input
                  type="number"
                  placeholder="1"
                  value={itemForm.stockQty}
                  onChange={(e) => setItemForm({...itemForm, stockQty: e.target.value})}
                  data-testid="input-item-stock"
                  className="w-full px-4 py-3 bg-secondary/50 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
            )}

            <button
              onClick={handleCreateItem}
              disabled={isCreatingItem || !itemForm.name.trim() || !itemForm.price}
              data-testid="button-save-item"
              className="w-full py-4 bg-primary hover:bg-primary/90 text-primary-foreground font-bold rounded-xl shadow-lg shadow-primary/25 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
            >
              {isCreatingItem ? t("processing") : (
                <>
                  <Plus className="w-5 h-5" />
                  {t("add")} {itemForm.type === "product" ? t("product") : t("service")}
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Add Category Modal */}
      {showCategoryModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end md:items-center justify-center" onClick={() => setShowCategoryModal(false)}>
          <div 
            className="bg-card w-full md:max-w-md rounded-t-3xl md:rounded-3xl p-6 shadow-2xl border-t md:border border-border animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold font-display flex items-center gap-2">
                <Tag className="w-5 h-5 text-primary" />
                {t("new_category")}
              </h2>
              <button onClick={() => setShowCategoryModal(false)} className="p-2 hover:bg-secondary rounded-full">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium mb-1.5">{t("category_name")}</label>
              <input
                type="text"
                placeholder="e.g. Electronics, Beverages..."
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                data-testid="input-category-name"
                className="w-full px-4 py-3 bg-secondary/50 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium mb-2">{t("color")}</label>
              <div className="flex gap-2 flex-wrap">
                {categoryColors.map((color) => (
                  <button
                    key={color}
                    onClick={() => setNewCategoryColor(color)}
                    className={cn(
                      "w-8 h-8 rounded-full transition-all",
                      newCategoryColor === color ? "ring-2 ring-offset-2 ring-foreground" : ""
                    )}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>

            <button
              onClick={handleCreateCategory}
              disabled={isCreatingCat || !newCategoryName.trim()}
              data-testid="button-save-category"
              className="w-full py-4 bg-primary hover:bg-primary/90 text-primary-foreground font-bold rounded-xl shadow-lg shadow-primary/25 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
            >
              {isCreatingCat ? t("processing") : (
                <>
                  <Plus className="w-5 h-5" />
                  {t("create_category")}
                </>
              )}
            </button>

            {/* Existing Categories */}
            {categories && categories.length > 0 && (
              <div className="mt-6 pt-6 border-t border-border">
                <h3 className="text-sm font-medium text-muted-foreground mb-3">{t("existing_categories")}</h3>
                <div className="space-y-2">
                  {categories.map((cat: any) => (
                    <div key={cat.id} className="flex items-center justify-between p-2 bg-secondary/30 rounded-lg">
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full" style={{ backgroundColor: cat.color }} />
                        <span className="text-sm font-medium">{cat.name}</span>
                      </div>
                      <button
                        onClick={() => deleteCategory(cat.id)}
                        className="p-1 hover:bg-destructive/10 text-muted-foreground hover:text-destructive rounded"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <BottomNav role="merchant" />
    </div>
  );
}
