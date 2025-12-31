import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { 
  LayoutDashboard, 
  Store, 
  ShoppingCart, 
  Package, 
  FileText, 
  Settings, 
  LogOut,
  ShieldCheck,
  TrendingUp,
  Users
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useLanguage } from "@/contexts/LanguageContext";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";

interface SidebarProps {
  role: "gov" | "merchant";
}

export function Sidebar({ role }: SidebarProps) {
  const [location] = useLocation();
  const { logout } = useAuth();
  const { t } = useLanguage();

  const govLinks = [
    { href: "/gov/dashboard", labelKey: "dashboard", icon: LayoutDashboard },
    { href: "/gov/merchants", labelKey: "merchants", icon: Store },
    { href: "/gov/users", labelKey: "users", icon: Users },
    { href: "/gov/reports", labelKey: "reports", icon: TrendingUp },
    { href: "/gov/audit", labelKey: "audit", icon: ShieldCheck },
    { href: "/gov/settings", labelKey: "settings", icon: Settings },
  ];

  const merchantLinks = [
    { href: "/merchant/dashboard", labelKey: "dashboard", icon: LayoutDashboard },
    { href: "/merchant/pos", labelKey: "pos", icon: ShoppingCart },
    { href: "/merchant/items", labelKey: "inventory", icon: Package },
    { href: "/merchant/sales", labelKey: "sales", icon: FileText },
    { href: "/merchant/audit", labelKey: "audit", icon: ShieldCheck },
    { href: "/merchant/settings", labelKey: "settings", icon: Settings },
  ];

  const links = role === "gov" ? govLinks : merchantLinks;

  return (
    <div className="hidden md:flex h-screen w-64 bg-card border-r border-border flex-col fixed left-0 top-0 z-20 shadow-xl">
      <div className="p-6 flex items-center justify-between border-b border-border/50">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground font-bold text-xl">
            {role === "gov" ? "G" : "M"}
          </div>
          <div>
            <h1 className="font-display font-bold text-lg leading-tight">
              {role === "gov" ? "GovPortal" : "RAVAS"}
            </h1>
            <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
              {role === "gov" ? "Admin" : "POS"}
            </p>
          </div>
        </div>
        <LanguageSwitcher />
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {links.map((link) => {
          const isActive = location === link.href;
          const Icon = link.icon;
          
          return (
            <Link key={link.href} href={link.href}>
              <div
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group cursor-pointer",
                  isActive 
                    ? "bg-primary text-primary-foreground shadow-md shadow-primary/25" 
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}
              >
                <Icon className={cn("w-5 h-5", isActive ? "text-white" : "text-muted-foreground group-hover:text-primary")} />
                <span className="font-medium text-sm">{t(link.labelKey)}</span>
              </div>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-border/50">
        <button 
          onClick={() => logout()}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-destructive hover:bg-destructive/10 transition-colors"
        >
          <LogOut className="w-5 h-5" />
          <span className="font-medium text-sm">{t("logout")}</span>
        </button>
      </div>
    </div>
  );
}
