import { Sidebar } from "@/components/Sidebar";
import { useItems } from "@/hooks/use-items";
import { useCreateSale } from "@/hooks/use-sales";
import { useState } from "react";
import { Search, ShoppingCart, Trash2, CreditCard, Banknote, Plus, Minus, X, Check } from "lucide-react";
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

export default function POSPage() {
  const { user } = useAuth();
  // For demo: use merchant 1. In real app, get merchantId from user's association
  const merchantId = 1;
  const { data: items, isLoading } = useItems(merchantId);
  const { mutate: createSale, isPending } = useCreateSale();
  const { toast } = useToast();
  
  const [cart, setCart] = useState<CartItem[]>([]);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "chapa">("cash");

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

  const removeFromCart = (itemId: number) => {
    setCart(prev => prev.filter(i => i.itemId !== itemId));
  };

  // Totals
  const subtotal = cart.reduce((acc, item) => acc + (item.price * item.qty), 0);
  const vatTotal = cart.reduce((acc, item) => acc + (item.price * item.qty * item.vatRate), 0);
  const total = subtotal + vatTotal;

  const handleCheckout = () => {
    if (cart.length === 0) return;
    
    // For Chapa simulation
    if (paymentMethod === "chapa") {
      toast({
        title: "Processing Chapa Payment",
        description: "Redirecting to payment gateway...",
      });
      // Simulate delay then success
      setTimeout(() => processSale(), 2000);
    } else {
      processSale();
    }
  };

  const processSale = () => {
    createSale({
      merchantId: 1, // Mock ID, usually from auth context
      cashierId: user?.id || "unknown",
      paymentMethod,
      lines: cart.map(item => ({
        itemId: item.itemId,
        description: item.name,
        qty: item.qty,
        unitPrice: item.price,
        vatRate: item.vatRate
      }))
    }, {
      onSuccess: (data) => {
        toast({
          title: "Payment Successful",
          description: `Receipt #${data.receiptNo} generated.`,
          action: <div className="bg-green-600 text-white px-3 py-1 rounded text-xs">Print</div>
        });
        setCart([]);
        setShowPaymentModal(false);
      }
    });
  };

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <Sidebar role="merchant" />
      
      {/* Main Content - Item Grid */}
      <div className="flex-1 ml-64 flex flex-col h-full relative">
        <header className="px-8 py-6 border-b border-border bg-background/80 backdrop-blur-md z-10 sticky top-0">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-2xl font-display font-bold">New Sale</h1>
            <div className="text-sm text-muted-foreground">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </div>
          </div>

          <div className="flex gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <input 
                placeholder="Search items..." 
                className="w-full pl-10 pr-4 py-2.5 bg-secondary/50 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            
            <div className="flex gap-2">
              {categories.map(cat => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={cn(
                    "px-4 py-2 rounded-xl text-sm font-medium capitalize transition-all",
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

        <div className="flex-1 p-8 overflow-y-auto bg-secondary/20">
          {isLoading ? (
             <div className="flex items-center justify-center h-full">
               <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
             </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-6">
              {filteredItems?.map((item: any) => (
                <div 
                  key={item.id}
                  onClick={() => addToCart(item)}
                  className="bg-card p-4 rounded-2xl border border-border shadow-sm hover:shadow-lg hover:-translate-y-1 hover:border-primary/30 transition-all cursor-pointer group"
                >
                  <div className="aspect-square rounded-xl bg-secondary mb-4 relative overflow-hidden">
                    {/* Placeholder for item image */}
                    <div className="absolute inset-0 flex items-center justify-center text-muted-foreground/30 font-display font-bold text-4xl group-hover:scale-110 transition-transform">
                      {item.name[0]}
                    </div>
                    <div className="absolute top-2 right-2 px-2 py-1 bg-black/50 backdrop-blur-md text-white text-xs font-bold rounded-lg">
                      Qty: {item.stockQty}
                    </div>
                  </div>
                  <h3 className="font-bold text-foreground truncate">{item.name}</h3>
                  <p className="text-primary font-medium mt-1">ETB {Number(item.price).toLocaleString()}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right Sidebar - Cart */}
      <div className="w-96 bg-card border-l border-border flex flex-col h-full shadow-2xl z-20">
        <div className="p-6 border-b border-border bg-card">
          <div className="flex items-center justify-between mb-4">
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

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-muted-foreground opacity-50">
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

        <div className="p-6 bg-secondary/30 border-t border-border space-y-4">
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
      </div>

      {/* Payment Modal */}
      {showPaymentModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center animate-fade-in">
          <div className="bg-card w-full max-w-md rounded-3xl p-8 shadow-2xl border border-border animate-enter">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold font-display">Select Payment</h2>
              <button onClick={() => setShowPaymentModal(false)} className="p-2 hover:bg-secondary rounded-full">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-8">
              <button
                onClick={() => setPaymentMethod("cash")}
                className={cn(
                  "p-4 rounded-2xl border-2 flex flex-col items-center gap-3 transition-all",
                  paymentMethod === "cash" 
                    ? "border-primary bg-primary/5 text-primary" 
                    : "border-border hover:border-primary/50"
                )}
              >
                <Banknote className="w-8 h-8" />
                <span className="font-bold">Cash</span>
              </button>
              
              <button
                onClick={() => setPaymentMethod("chapa")}
                className={cn(
                  "p-4 rounded-2xl border-2 flex flex-col items-center gap-3 transition-all",
                  paymentMethod === "chapa" 
                    ? "border-primary bg-primary/5 text-primary" 
                    : "border-border hover:border-primary/50"
                )}
              >
                <CreditCard className="w-8 h-8" />
                <span className="font-bold">Chapa</span>
              </button>
            </div>

            <div className="bg-secondary/50 rounded-xl p-4 mb-8 text-center">
              <p className="text-sm text-muted-foreground mb-1">Total Amount Due</p>
              <p className="text-3xl font-bold font-display">ETB {total.toLocaleString()}</p>
            </div>

            <button
              onClick={handleCheckout}
              disabled={isPending}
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
    </div>
  );
}
