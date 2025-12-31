import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LanguageProvider } from "@/contexts/LanguageContext";
import NotFound from "@/pages/not-found";

// Auth
import AuthPage from "@/pages/Auth";

// Merchant Pages
import MerchantDashboard from "@/pages/merchant/Dashboard";
import POSPage from "@/pages/merchant/POS";
import InventoryPage from "@/pages/merchant/Inventory";
import MerchantAuditLogs from "@/pages/merchant/AuditLogs";

// Gov Pages
import GovDashboardPage from "@/pages/gov/Dashboard";
import GovMerchantsPage from "@/pages/gov/Merchants";
import GovUsersPage from "@/pages/gov/Users";
import GovAuditLogs from "@/pages/gov/AuditLogs";
import GovReportsPage from "@/pages/gov/Reports";
import GovSettingsPage from "@/pages/gov/Settings";

// Public Pages
import VerifyPage from "@/pages/public/Verify";
import RegisterPage from "@/pages/public/Register";
import PaymentSuccessPage from "@/pages/public/PaymentSuccess";

// Platform Owner Pages
import PlatformDashboard from "@/pages/platform/Dashboard";

import { useAuth } from "@/hooks/use-auth";

function ProtectedRoute({ component: Component, role }: { component: any, role?: "gov" | "merchant" | "platform" }) {
  const { user, isLoading } = useAuth();

  if (isLoading) return <div className="h-screen flex items-center justify-center"><div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div></div>;
  
  if (!user) {
    window.location.href = "/";
    return null;
  }
  
  if (role === "platform" && user.role !== "platform_owner") {
    window.location.href = user.role === "gov_admin" ? "/gov/dashboard" : "/merchant/dashboard";
    return null;
  }
  
  if (role === "gov" && user.role !== "gov_admin") {
    window.location.href = user.role === "platform_owner" ? "/platform/dashboard" : "/merchant/dashboard";
    return null;
  }
  
  if (role === "merchant" && (user.role === "gov_admin" || user.role === "platform_owner")) {
    window.location.href = user.role === "gov_admin" ? "/gov/dashboard" : "/platform/dashboard";
    return null;
  }
  
  return <Component />;
}

function Router() {
  return (
    <Switch>
      {/* Public Routes */}
      <Route path="/" component={AuthPage} />
      <Route path="/register" component={RegisterPage} />
      <Route path="/verify" component={VerifyPage} />
      <Route path="/verify/:code" component={VerifyPage} />
      <Route path="/public/receipt/:code" component={VerifyPage} />
      <Route path="/payment-success" component={PaymentSuccessPage} />

      {/* Merchant Routes */}
      <Route path="/merchant/dashboard">
        <ProtectedRoute component={MerchantDashboard} role="merchant" />
      </Route>
      <Route path="/merchant/pos">
        <ProtectedRoute component={POSPage} role="merchant" />
      </Route>
      <Route path="/merchant/items">
        <ProtectedRoute component={InventoryPage} role="merchant" />
      </Route>
      <Route path="/merchant/sales">
        <ProtectedRoute component={MerchantDashboard} role="merchant" />
      </Route>
      <Route path="/merchant/audit">
        <ProtectedRoute component={MerchantAuditLogs} role="merchant" />
      </Route>
      <Route path="/merchant/settings">
        <ProtectedRoute component={MerchantDashboard} role="merchant" />
      </Route>

      {/* Government Routes */}
      <Route path="/gov/dashboard">
        <ProtectedRoute component={GovDashboardPage} role="gov" />
      </Route>
      <Route path="/gov/merchants">
        <ProtectedRoute component={GovMerchantsPage} role="gov" />
      </Route>
      <Route path="/gov/users">
        <ProtectedRoute component={GovUsersPage} role="gov" />
      </Route>
      <Route path="/gov/reports">
        <ProtectedRoute component={GovReportsPage} role="gov" />
      </Route>
      <Route path="/gov/audit">
        <ProtectedRoute component={GovAuditLogs} role="gov" />
      </Route>
      <Route path="/gov/settings">
        <ProtectedRoute component={GovSettingsPage} role="gov" />
      </Route>

      {/* Platform Owner Routes */}
      <Route path="/platform/dashboard">
        <ProtectedRoute component={PlatformDashboard} role="platform" />
      </Route>

      {/* Fallback */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <TooltipProvider>
          <Router />
          <Toaster />
        </TooltipProvider>
      </LanguageProvider>
    </QueryClientProvider>
  );
}

export default App;
