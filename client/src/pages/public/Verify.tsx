import { useVerifyReceipt } from "@/hooks/use-sales";
import { useState } from "react";
import { Search, CheckCircle, XCircle, FileText, Calendar, Building2 } from "lucide-react";

export default function VerifyPage() {
  const [code, setCode] = useState("");
  const { data: result, isLoading, error } = useVerifyReceipt(code);

  // Debounced search logic would be better in production, but direct controlled input for now
  
  return (
    <div className="min-h-screen bg-background flex flex-col items-center p-8">
      <header className="w-full max-w-4xl flex justify-between items-center mb-16">
        <div className="flex items-center gap-2 font-bold font-display text-xl">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-white">V</div>
          GovVerify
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
                <div className="p-8 space-y-6">
                  <div className="flex items-start gap-4 pb-6 border-b border-border">
                    <div className="w-12 h-12 bg-secondary rounded-xl flex items-center justify-center text-foreground">
                      <Building2 className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Merchant</p>
                      <h3 className="text-lg font-bold">{result.merchant?.businessName}</h3>
                      <p className="text-sm font-mono text-muted-foreground">TIN: {result.merchant?.tin}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <div className="flex items-center gap-2 text-muted-foreground mb-1 text-sm">
                        <Calendar className="w-4 h-4" /> Date
                      </div>
                      <p className="font-medium">
                        {new Date(result.sale?.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div>
                      <div className="flex items-center gap-2 text-muted-foreground mb-1 text-sm">
                        <FileText className="w-4 h-4" /> Amount
                      </div>
                      <p className="font-medium text-lg">ETB {Number(result.sale?.total).toLocaleString()}</p>
                    </div>
                  </div>

                  <div className="bg-secondary/30 rounded-xl p-4 flex justify-between items-center text-sm">
                    <span className="text-muted-foreground">VAT Amount (15%)</span>
                    <span className="font-bold">ETB {Number(result.sale?.vatTotal).toLocaleString()}</span>
                  </div>
                </div>
              </div>
            ) : error ? (
              <div className="p-10 text-center">
                <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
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
