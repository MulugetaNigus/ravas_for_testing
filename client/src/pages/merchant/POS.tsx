import { Sidebar } from "@/components/Sidebar";
import { BottomNav } from "@/components/BottomNav";
import { useItems, useCreateItem } from "@/hooks/use-items";
import { useCreateSale } from "@/hooks/use-sales";
import { useState } from "react";
import { Search, ShoppingCart, CreditCard, Banknote, Plus, Minus, X, Check, Zap, Package, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";

interface CartItem {
  itemId: number;
  name: string;
  price: number;
  qty: number;
  vatRate: number;
}

interface QuickItemForm {
  name: string;
  type: "product" | "service";
  price: string;
  vatRate: string;
  stockQty: string;
}

const defaultQuickItem: QuickItemForm = {
  name: "",
  type: "product",
  price: "",
  vatRate: "0.15",
  stockQty: "1",
};

export default function POSPage() {
  const { user } = useAuth();
  const merchantId = 1;
  const { data: items, isLoading } = useItems(merchantId);
  const { mutate: createSale, isPending } = useCreateSale();
  const { mutate: createItem, isPending: isCreatingItem } = useCreateItem();
  const { toast } = useToast();
  
  const [cart, setCart] = useState<CartItem[]>([]);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showMobileCart, setShowMobileCart] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "chapa">("cash");
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [quickItem, setQuickItem] = useState<QuickItemForm>(defaultQuickItem);
  const [addToCartAfterCreate, setAddToCartAfterCreate] = useState(true);
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerTin, setCustomerTin] = useState("");

  const categories = ["all", "drinks", "food", "services"];

  const filteredItems = items?.filter((item: any) => 
    item.name.toLowerCase().includes(search.toLowerCase()) && 
    (selectedCategory === "all" || item.type === selectedCategory)
  );

  const addToCart = (item: any) => {
    setCart(prev => {
      const existing = prev.find(i => i.itemId === item.id);
      if (existing) {
        return prev.map(i => i.itemId === item.id ? { ...i, qty: i.qty + 1 } : i);
      }
      return [...prev, { 
        itemId: item.id, 
        name: item.name, 
        price: Number(item.price), 
        qty: 1,
        vatRate: Number(item.vatRate)
      }];
    });
  };

  const updateQty = (itemId: number, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.itemId === itemId) {
        const newQty = Math.max(0, item.qty + delta);
        return { ...item, qty: newQty };
      }
      return item;
    }).filter(item => item.qty > 0));
  };

  const subtotal = cart.reduce((acc, item) => acc + (item.price * item.qty), 0);
  const vatTotal = cart.reduce((acc, item) => acc + (item.price * item.qty * item.vatRate), 0);
  const total = subtotal + vatTotal;
  const cartCount = cart.reduce((acc, item) => acc + item.qty, 0);

  const handleCheckout = () => {
    if (cart.length === 0) return;
    if (paymentMethod === "chapa") {
      toast({ title: "Processing Chapa Payment", description: "Redirecting to payment gateway..." });
      setTimeout(() => processSale(), 2000);
    } else {
      processSale();
    }
  };

  const processSale = () => {
    createSale({
      merchantId: 1,
      cashierId: user?.id || "unknown",
      paymentMethod,
      customerPhone: customerPhone || undefined,
      customerTin: customerTin || undefined,
      lines: cart.map(item => ({
        itemId: item.itemId,
        description: item.name,
        qty: item.qty,
        unitPrice: item.price,
        vatRate: item.vatRate
      }))
    }, {
      onSuccess: (data: any) => {
        // If Chapa payment, redirect to checkout page
        if (data.paymentUrl) {
          toast({
            title: "Redirecting to Chapa",
            description: "Opening payment page...",
          });
          window.location.href = data.paymentUrl;
          return;
        }
        
        // Cash payment - show success immediately
        toast({
          title: "Payment Successful",
          description: `Receipt #${data.receiptNo} generated.${customerPhone ? " SMS receipt sent." : ""}`,
        });
        setCart([]);
        setCustomerPhone("");
        setCustomerTin("");
        setShowPaymentModal(false);
        setShowMobileCart(false);
      }
    });
  };

  const handleQuickCreate = () => {
    if (!quickItem.name.trim() || !quickItem.price) {
      toast({ title: "Error", description: "Name and price are required", variant: "destructive" });
      return;
    }

    createItem({
      merchantId,
      name: quickItem.name.trim(),
      type: quickItem.type,
      price: quickItem.price,
      vatRate: quickItem.vatRate,
      stockEnabled: quickItem.type === "product",
      stockQty: quickItem.type === "product" ? parseInt(quickItem.stockQty) || 1 : 0,
      isActive: true,
    }, {
      onSuccess: (newItem: any) => {
        if (addToCartAfterCreate) {
          addToCart(newItem);
        }
        setQuickItem(defaultQuickItem);
        setShowQuickAdd(false);
        toast({ title: "Item Created", description: `${newItem.name} added to inventory` });
      }
    });
  };

  const CartContent = () => (
    <>
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {cart.length === 0 ? (
          <div className="h-40 flex flex-col items-center justify-center text-muted-foreground opacity-50">
            <ShoppingCart className="w-12 h-12 mb-3" />
            <p>Cart is empty</p>
          </div>
        ) : (
          cart.map((item) => (
            <div key={item.itemId} className="flex gap-3 p-3 bg-secondary/30 rounded-xl border border-border/50">
              <div className="flex-1">
                <h4 className="font-bold text-sm">{item.name}</h4>
                <p className="text-xs text-muted-foreground mt-1">ETB {item.price.toLocaleString()}</p>
              </div>
              <div className="flex flex-col items-end gap-2">
                <div className="flex items-center gap-2 bg-background rounded-lg border border-border p-1">
                  <button onClick={() => updateQty(item.itemId, -1)} className="p-1 hover:bg-secondary rounded">
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="text-xs font-bold w-4 text-center">{item.qty}</span>
                  <button onClick={() => updateQty(item.itemId, 1)} className="p-1 hover:bg-secondary rounded">
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
                <p className="text-sm font-bold">{(item.price * item.qty).toLocaleString()}</p>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="p-4 md:p-6 bg-secondary/30 border-t border-border space-y-4">
        <div className="space-y-2 text-sm">
          <div className="flex justify-between text-muted-foreground">
            <span>Subtotal</span>
            <span>{subtotal.toLocaleString()}</span>
          </div>
          <div className="flex justify-between text-muted-foreground">
            <span>VAT (15%)</span>
            <span>{vatTotal.toLocaleString()}</span>
          </div>
          <div className="flex justify-between text-lg font-bold text-foreground pt-2 border-t border-border">
            <span>Total</span>
            <span>ETB {total.toLocaleString()}</span>
          </div>
        </div>

        <button
          disabled={cart.length === 0}
          onClick={() => setShowPaymentModal(true)}
          className="w-full py-4 bg-primary hover:bg-primary/90 text-primary-foreground font-bold rounded-xl shadow-lg shadow-primary/25 disabled:opacity-50 disabled:cursor-not-allowed transition-all active:scale-95"
        >
          Charge ETB {total.toLocaleString()}
        </button>
      </div>
    </>
  );

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-background">
      <Sidebar role="merchant" />
      
      {/* Main Content */}
      <div className="flex-1 md:ml-64 flex flex-col pb-16 md:pb-0">
        {/* Header */}
        <header className="px-4 md:px-8 py-4 md:py-6 border-b border-border bg-background/80 backdrop-blur-md z-10 sticky top-0">
          <div className="flex justify-between items-center gap-2 mb-4">
            <h1 className="text-xl md:text-2xl font-display font-bold">New Sale</h1>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowQuickAdd(true)}
                data-testid="button-quick-add"
                className="flex items-center gap-1.5 px-3 py-2 bg-primary/10 text-primary hover:bg-primary/20 rounded-xl text-sm font-medium transition-all active:scale-95"
              >
                <Zap className="w-4 h-4" />
                <span className="hidden sm:inline">Quick Add</span>
              </button>
              <div className="hidden md:block text-sm text-muted-foreground">
                {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
              </div>
            </div>
          </div>

          <div className="flex flex-col md:flex-row gap-3 md:gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <input 
                placeholder="Search items..." 
                className="w-full pl-10 pr-4 py-2.5 bg-secondary/50 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                data-testid="input-search"
              />
            </div>
            
            <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-hide">
              {categories.map(cat => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  data-testid={`button-category-${cat}`}
                  className={cn(
                    "px-3 md:px-4 py-2 rounded-xl text-sm font-medium capitalize transition-all whitespace-nowrap flex-shrink-0",
                    selectedCategory === cat 
                      ? "bg-primary text-primary-foreground shadow-md shadow-primary/20" 
                      : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </header>

        {/* Item Grid */}
        <div className="flex-1 p-4 md:p-8 overflow-y-auto bg-secondary/20">
          {isLoading ? (
             <div className="flex items-center justify-center h-full min-h-[200px]">
               <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
             </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-6">
              {filteredItems?.map((item: any) => (
                <div 
                  key={item.id}
                  onClick={() => addToCart(item)}
                  data-testid={`card-item-${item.id}`}
                  className="bg-card p-3 md:p-4 rounded-xl md:rounded-2xl border border-border shadow-sm hover:shadow-lg hover:-translate-y-1 hover:border-primary/30 transition-all cursor-pointer group active:scale-95"
                >
                  <div className="aspect-square rounded-lg md:rounded-xl bg-secondary mb-3 md:mb-4 relative overflow-hidden">
                    <div className="absolute inset-0 flex items-center justify-center text-muted-foreground/30 font-display font-bold text-3xl md:text-4xl group-hover:scale-110 transition-transform">
                      {item.name[0]}
                    </div>
                    <div className="absolute top-1.5 right-1.5 md:top-2 md:right-2 px-1.5 py-0.5 md:px-2 md:py-1 bg-black/50 backdrop-blur-md text-white text-[10px] md:text-xs font-bold rounded-md md:rounded-lg">
                      {item.stockQty}
                    </div>
                  </div>
                  <h3 className="font-bold text-sm md:text-base text-foreground truncate">{item.name}</h3>
                  <p className="text-primary font-medium text-sm md:text-base mt-0.5 md:mt-1">ETB {Number(item.price).toLocaleString()}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Desktop Cart Sidebar */}
      <div className="hidden md:flex w-96 bg-card border-l border-border flex-col h-screen sticky top-0 shadow-2xl z-20">
        <div className="p-6 border-b border-border bg-card">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-display font-bold flex items-center gap-2">
              <ShoppingCart className="w-5 h-5" />
              Current Order
            </h2>
            <button 
              onClick={() => setCart([])}
              className="text-xs text-destructive hover:bg-destructive/10 px-2 py-1 rounded transition-colors"
            >
              Clear
            </button>
          </div>
        </div>
        <CartContent />
      </div>

      {/* Mobile Floating Cart Button */}
      {cart.length > 0 && !showMobileCart && (
        <button
          onClick={() => setShowMobileCart(true)}
          className="md:hidden fixed bottom-20 right-4 z-40 bg-primary text-primary-foreground p-4 rounded-full shadow-xl shadow-primary/30 flex items-center gap-2 active:scale-95 transition-transform"
          data-testid="button-mobile-cart"
        >
          <ShoppingCart className="w-5 h-5" />
          <span className="font-bold">{cartCount}</span>
          <span className="font-semibold">ETB {total.toLocaleString()}</span>
        </button>
      )}

      {/* Mobile Cart Sheet */}
      {showMobileCart && (
        <div className="md:hidden fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" onClick={() => setShowMobileCart(false)}>
          <div 
            className="absolute bottom-0 left-0 right-0 bg-card rounded-t-3xl max-h-[85vh] flex flex-col animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-border flex items-center justify-between">
              <h2 className="text-lg font-display font-bold flex items-center gap-2">
                <ShoppingCart className="w-5 h-5" />
                Your Order ({cartCount})
              </h2>
              <button onClick={() => setShowMobileCart(false)} className="p-2 hover:bg-secondary rounded-full">
                <X className="w-5 h-5" />
              </button>
            </div>
            <CartContent />
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {showPaymentModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end md:items-center justify-center animate-fade-in">
          <div className="bg-card w-full md:max-w-md rounded-t-3xl md:rounded-3xl p-6 md:p-8 shadow-2xl border-t md:border border-border animate-slide-up md:animate-enter">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl md:text-2xl font-bold font-display">Customer & Payment</h2>
              <button onClick={() => setShowPaymentModal(false)} className="p-2 hover:bg-secondary rounded-full">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Customer Info */}
            <div className="space-y-3 mb-6">
              <div>
                <label className="block text-sm font-medium mb-1.5">Phone Number (for SMS receipt)</label>
                <input
                  type="tel"
                  placeholder="0912345678 or +251912345678"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  data-testid="input-customer-phone"
                  className="w-full px-4 py-3 bg-secondary/50 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5">TIN (optional)</label>
                <input
                  type="text"
                  placeholder="Customer Tax ID"
                  value={customerTin}
                  onChange={(e) => setCustomerTin(e.target.value)}
                  data-testid="input-customer-tin"
                  className="w-full px-4 py-3 bg-secondary/50 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6 md:mb-8">
              <button
                onClick={() => setPaymentMethod("cash")}
                data-testid="button-payment-cash"
                className={cn(
                  "p-4 rounded-2xl border-2 flex flex-col items-center gap-2 md:gap-3 transition-all",
                  paymentMethod === "cash" 
                    ? "border-primary bg-primary/5 text-primary" 
                    : "border-border hover:border-primary/50"
                )}
              >
                <Banknote className="w-6 h-6 md:w-8 md:h-8" />
                <span className="font-bold text-sm md:text-base">Cash</span>
              </button>
              
              <button
                onClick={() => setPaymentMethod("chapa")}
                data-testid="button-payment-chapa"
                className={cn(
                  "p-4 rounded-2xl border-2 flex flex-col items-center gap-2 md:gap-3 transition-all",
                  paymentMethod === "chapa" 
                    ? "border-primary bg-primary/5 text-primary" 
                    : "border-border hover:border-primary/50"
                )}
              >
                <CreditCard className="w-6 h-6 md:w-8 md:h-8" />
                <span className="font-bold text-sm md:text-base">Chapa</span>
              </button>
            </div>

            <div className="bg-secondary/50 rounded-xl p-4 mb-6 md:mb-8 text-center">
              <p className="text-sm text-muted-foreground mb-1">Total Amount Due</p>
              <p className="text-2xl md:text-3xl font-bold font-display">ETB {total.toLocaleString()}</p>
            </div>

            <button
              onClick={handleCheckout}
              disabled={isPending}
              data-testid="button-confirm-payment"
              className="w-full py-4 bg-primary hover:bg-primary/90 text-primary-foreground font-bold rounded-xl shadow-lg shadow-primary/25 flex items-center justify-center gap-2 transition-all active:scale-95"
            >
              {isPending ? (
                <>Processing...</>
              ) : (
                <>
                  <Check className="w-5 h-5" />
                  Confirm Payment
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Quick Add Modal */}
      {showQuickAdd && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end md:items-center justify-center animate-fade-in" onClick={() => setShowQuickAdd(false)}>
          <div 
            className="bg-card w-full md:max-w-md rounded-t-3xl md:rounded-3xl p-6 md:p-8 shadow-2xl border-t md:border border-border animate-slide-up md:animate-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl md:text-2xl font-bold font-display flex items-center gap-2">
                <Zap className="w-5 h-5 text-primary" />
                Quick Add Item
              </h2>
              <button onClick={() => setShowQuickAdd(false)} className="p-2 hover:bg-secondary rounded-full">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Type Selection */}
            <div className="grid grid-cols-2 gap-3 mb-5">
              <button
                type="button"
                onClick={() => setQuickItem({...quickItem, type: "product"})}
                data-testid="button-type-product"
                className={cn(
                  "p-3 rounded-xl border-2 flex items-center justify-center gap-2 transition-all",
                  quickItem.type === "product" 
                    ? "border-primary bg-primary/5 text-primary" 
                    : "border-border hover:border-primary/50"
                )}
              >
                <Package className="w-5 h-5" />
                <span className="font-medium">Product</span>
              </button>
              <button
                type="button"
                onClick={() => setQuickItem({...quickItem, type: "service"})}
                data-testid="button-type-service"
                className={cn(
                  "p-3 rounded-xl border-2 flex items-center justify-center gap-2 transition-all",
                  quickItem.type === "service" 
                    ? "border-primary bg-primary/5 text-primary" 
                    : "border-border hover:border-primary/50"
                )}
              >
                <Wrench className="w-5 h-5" />
                <span className="font-medium">Service</span>
              </button>
            </div>

            {/* Name */}
            <div className="mb-4">
              <label className="block text-sm font-medium mb-1.5">Name</label>
              <input
                type="text"
                placeholder="e.g. Espresso Coffee"
                value={quickItem.name}
                onChange={(e) => setQuickItem({...quickItem, name: e.target.value})}
                data-testid="input-quick-name"
                className="w-full px-4 py-3 bg-secondary/50 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            {/* Price and VAT */}
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div>
                <label className="block text-sm font-medium mb-1.5">Price (ETB)</label>
                <input
                  type="number"
                  placeholder="0.00"
                  value={quickItem.price}
                  onChange={(e) => setQuickItem({...quickItem, price: e.target.value})}
                  data-testid="input-quick-price"
                  className="w-full px-4 py-3 bg-secondary/50 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5">VAT Rate</label>
                <select
                  value={quickItem.vatRate}
                  onChange={(e) => setQuickItem({...quickItem, vatRate: e.target.value})}
                  data-testid="select-quick-vat"
                  className="w-full px-4 py-3 bg-secondary/50 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="0.15">15% (Standard)</option>
                  <option value="0.10">10%</option>
                  <option value="0.05">5%</option>
                  <option value="0">0% (Exempt)</option>
                </select>
              </div>
            </div>

            {/* Stock (only for products) */}
            {quickItem.type === "product" && (
              <div className="mb-5">
                <label className="block text-sm font-medium mb-1.5">Initial Stock</label>
                <input
                  type="number"
                  placeholder="1"
                  value={quickItem.stockQty}
                  onChange={(e) => setQuickItem({...quickItem, stockQty: e.target.value})}
                  data-testid="input-quick-stock"
                  className="w-full px-4 py-3 bg-secondary/50 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
            )}

            {/* Add to cart toggle */}
            <label className="flex items-center gap-3 mb-6 cursor-pointer">
              <input
                type="checkbox"
                checked={addToCartAfterCreate}
                onChange={(e) => setAddToCartAfterCreate(e.target.checked)}
                className="w-5 h-5 rounded border-border text-primary focus:ring-primary/20"
              />
              <span className="text-sm">Add to cart immediately</span>
            </label>

            <button
              onClick={handleQuickCreate}
              disabled={isCreatingItem || !quickItem.name.trim() || !quickItem.price}
              data-testid="button-create-item"
              className="w-full py-4 bg-primary hover:bg-primary/90 text-primary-foreground font-bold rounded-xl shadow-lg shadow-primary/25 flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isCreatingItem ? (
                <>Creating...</>
              ) : (
                <>
                  <Plus className="w-5 h-5" />
                  Create & {addToCartAfterCreate ? "Add to Cart" : "Save"}
                </>
              )}
            </button>
          </div>
        </div>
      )}
      
      <BottomNav role="merchant" />
    </div>
  );
}
