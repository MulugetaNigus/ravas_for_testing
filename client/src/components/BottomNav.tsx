import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { 
  LayoutDashboard, 
  ShoppingCart, 
  Package, 
  FileText, 
  Settings,
  Store,
  TrendingUp,
  Users,
  ShieldCheck
} from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

interface BottomNavProps {
  role: "gov" | "merchant";
}

export function BottomNav({ role }: BottomNavProps) {
  const [location] = useLocation();
  const { t } = useLanguage();

  const merchantLinks = [
    { href: "/merchant/dashboard", labelKey: "dashboard", icon: LayoutDashboard },
    { href: "/merchant/pos", labelKey: "pos", icon: ShoppingCart },
    { href: "/merchant/items", labelKey: "inventory", icon: Package },
    { href: "/merchant/audit", labelKey: "audit", icon: ShieldCheck },
    { href: "/merchant/settings", labelKey: "settings", icon: Settings },
  ];

  const govLinks = [
    { href: "/gov/dashboard", labelKey: "dashboard", icon: LayoutDashboard },
    { href: "/gov/merchants", labelKey: "merchants", icon: Store },
    { href: "/gov/users", labelKey: "users", icon: Users },
    { href: "/gov/audit", labelKey: "audit", icon: ShieldCheck },
  ];

  const links = role === "gov" ? govLinks : merchantLinks;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border safe-area-bottom md:hidden">
      <div className="flex items-center justify-around h-16 px-2">
        {links.map((link) => {
          const isActive = location === link.href || location.startsWith(link.href + "/");
          const Icon = link.icon;
          
          return (
            <Link key={link.href} href={link.href}>
              <div
                className={cn(
                  "flex flex-col items-center justify-center gap-0.5 px-3 py-2 rounded-xl transition-all min-w-[60px]",
                  isActive 
                    ? "text-primary" 
                    : "text-muted-foreground"
                )}
              >
                <div className={cn(
                  "p-1.5 rounded-xl transition-all",
                  isActive && "bg-primary/10"
                )}>
                  <Icon className={cn("w-5 h-5", isActive && "text-primary")} />
                </div>
                <span className={cn(
                  "text-[10px] font-medium",
                  isActive && "text-primary font-semibold"
                )}>
                  {t(link.labelKey)}
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
