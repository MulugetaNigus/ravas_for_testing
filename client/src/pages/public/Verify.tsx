import { useVerifyReceipt } from "@/hooks/use-sales";
import { useState, useEffect } from "react";
import { useParams } from "wouter";
import { Search, CheckCircle, XCircle, FileText, Calendar, Building2, Phone, Receipt, ShoppingBag } from "lucide-react";

export default function VerifyPage() {
  const params = useParams<{ code?: string }>();
  const [code, setCode] = useState(params.code || "");
  const { data: result, isLoading, error } = useVerifyReceipt(code);

  useEffect(() => {
    if (params.code) {
      setCode(params.code);
    }
  }, [params.code]);
  
  return (
    <div className="min-h-screen bg-background flex flex-col items-center p-4 sm:p-8">
      <header className="w-full max-w-4xl flex justify-between items-center mb-8 sm:mb-16">
        <div className="flex items-center gap-2 font-bold font-display text-xl">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-white">R</div>
          RAVAS
        </div>
        <a href="/" className="text-sm font-medium hover:text-primary">Merchant Login</a>
      </header>

      <main className="w-full max-w-lg">
        <div className="text-center mb-10">
          <h1 className="text-4xl font-display font-bold mb-4">Verify Receipt</h1>
          <p className="text-muted-foreground">Enter the unique transaction code found on your receipt to verify its authenticity and tax status.</p>
        </div>

        <div className="relative mb-12">
          <input 
            className="w-full h-16 pl-6 pr-16 text-xl rounded-2xl border-2 border-border bg-card shadow-lg focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition-all placeholder:text-muted-foreground/50"
            placeholder="e.g. RCP-2024-8X92"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <div className="absolute right-4 top-1/2 -translate-y-1/2">
             {isLoading ? (
               <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full"></div>
             ) : (
               <Search className="w-6 h-6 text-muted-foreground" />
             )}
          </div>
        </div>

        {/* Results Card */}
        {code.length > 5 && (
          <div className="bg-card rounded-3xl border border-border shadow-2xl overflow-hidden animate-enter">
            {result ? (
              <div>
                <div className="bg-green-500 text-white p-6 flex items-center justify-center gap-3">
                  <CheckCircle className="w-8 h-8" />
                  <span className="text-xl font-bold">Valid Receipt</span>
                </div>
                <div className="p-6 sm:p-8 space-y-6">
                  {/* Receipt Number */}
                  <div className="text-center pb-4 border-b border-border">
                    <div className="flex items-center justify-center gap-2 text-muted-foreground mb-1 text-sm">
                      <Receipt className="w-4 h-4" /> Receipt Number
                    </div>
                    <p className="font-mono text-lg font-bold">{result.sale?.receiptNo}</p>
                  </div>

                  {/* Merchant Info */}
                  <div className="flex items-start gap-4 pb-4 border-b border-border">
                    <div className="w-12 h-12 bg-secondary rounded-xl flex items-center justify-center text-foreground shrink-0">
                      <Building2 className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Merchant</p>
                      <h3 className="text-lg font-bold">{result.merchant?.businessName}</h3>
                      <p className="text-sm font-mono text-muted-foreground">TIN: {result.merchant?.tin}</p>
                      {result.merchant?.address && (
                        <p className="text-sm text-muted-foreground mt-1">{result.merchant.address}</p>
                      )}
                    </div>
                  </div>

                  {/* Date and Payment Method */}
                  <div className="grid grid-cols-2 gap-4 pb-4 border-b border-border">
                    <div>
                      <div className="flex items-center gap-2 text-muted-foreground mb-1 text-sm">
                        <Calendar className="w-4 h-4" /> Date
                      </div>
                      <p className="font-medium">
                        {new Date(result.sale?.createdAt).toLocaleDateString()}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(result.sale?.createdAt).toLocaleTimeString()}
                      </p>
                    </div>
                    <div>
                      <div className="flex items-center gap-2 text-muted-foreground mb-1 text-sm">
                        <FileText className="w-4 h-4" /> Payment
                      </div>
                      <p className="font-medium capitalize">{result.sale?.paymentMethod}</p>
                      <p className="text-sm text-muted-foreground capitalize">{result.sale?.status}</p>
                    </div>
                  </div>

                  {/* Line Items */}
                  {result.lines && result.lines.length > 0 && (
                    <div className="pb-4 border-b border-border">
                      <div className="flex items-center gap-2 text-muted-foreground mb-3 text-sm">
                        <ShoppingBag className="w-4 h-4" /> Items Purchased
                      </div>
                      <div className="space-y-2">
                        {result.lines.map((line: any, index: number) => (
                          <div key={index} className="flex justify-between items-center text-sm bg-secondary/20 rounded-lg p-3">
                            <div className="flex-1">
                              <p className="font-medium">{line.itemName}</p>
                              <p className="text-muted-foreground text-xs">
                                {line.qty} x ETB {Number(line.unitPrice).toLocaleString()}
                              </p>
                            </div>
                            <p className="font-medium">ETB {Number(line.lineTotal).toLocaleString()}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Totals */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-muted-foreground">Subtotal</span>
                      <span className="font-medium">ETB {Number(result.sale?.subtotal).toLocaleString()}</span>
                    </div>
                    <div className="bg-secondary/30 rounded-xl p-4 flex justify-between items-center text-sm">
                      <span className="text-muted-foreground">VAT Amount (15%)</span>
                      <span className="font-bold">ETB {Number(result.sale?.vatTotal).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center pt-2 border-t border-border">
                      <span className="font-bold text-lg">Total</span>
                      <span className="font-bold text-xl text-primary">ETB {Number(result.sale?.total).toLocaleString()}</span>
                    </div>
                  </div>

                  {/* Customer Phone */}
                  {result.sale?.customerPhone && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground pt-2">
                      <Phone className="w-4 h-4" />
                      <span>Receipt sent to: {result.sale.customerPhone}</span>
                    </div>
                  )}
                </div>
              </div>
            ) : error ? (
              <div className="p-10 text-center">
                <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <XCircle className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold mb-2">Invalid Code</h3>
                <p className="text-muted-foreground">We couldn't find a record for this receipt number. Please check carefully and try again.</p>
              </div>
            ) : null}
          </div>
        )}
      </main>
      
      <footer className="mt-auto pt-16 pb-8 text-center text-sm text-muted-foreground">
        © 2024 Federal Tax Authority. All rights reserved.
      </footer>
    </div>
  );
}
