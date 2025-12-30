import { useAuth } from "@/hooks/use-auth";
import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { ShieldCheck, Store, ChevronRight, Loader2, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

export default function AuthPage() {
  const { user, isAuthenticated, isLoading, login, isLoggingIn } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (isAuthenticated && !isLoading && user) {
      if (user.role === "platform_owner") {
        setLocation("/platform/dashboard");
      } else if (user.role === "gov_admin") {
        setLocation("/gov/dashboard");
      } else {
        setLocation("/merchant/dashboard");
      }
    }
  }, [isAuthenticated, isLoading, user, setLocation]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email || !password) {
      toast({
        title: "Error",
        description: "Please enter both email and password",
        variant: "destructive",
      });
      return;
    }

    try {
      await login({ email, password });
      toast({
        title: "Welcome!",
        description: "You have been logged in successfully",
      });
    } catch (error: any) {
      toast({
        title: "Login Failed",
        description: error.message || "Invalid email or password",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row overflow-hidden">
      <div className="w-full md:w-1/2 lg:w-3/5 bg-primary relative flex items-center justify-center p-12 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary to-indigo-600 opacity-90"></div>
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-20"></div>
        
        <div className="absolute top-20 left-20 w-32 h-32 rounded-full bg-white/10 blur-2xl"></div>
        <div className="absolute bottom-20 right-20 w-64 h-64 rounded-full bg-indigo-500/20 blur-3xl"></div>

        <div className="relative z-10 text-white max-w-lg animate-enter">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-white/20 backdrop-blur-md rounded-xl">
              <ShieldCheck className="w-8 h-8" />
            </div>
            <h1 className="text-3xl font-display font-bold">RAVAS</h1>
          </div>
          
          <h2 className="text-5xl font-display font-bold leading-tight mb-6">
            Revenue Authority <br/>
            <span className="text-indigo-200">VAT System</span>
          </h2>
          
          <p className="text-lg text-indigo-100 leading-relaxed mb-8">
            Empowering businesses with seamless point-of-sale solutions while ensuring transparent, real-time tax compliance for government oversight.
          </p>
          
          <div className="grid grid-cols-2 gap-6">
            <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/10">
              <Store className="w-6 h-6 mb-3 text-indigo-200" />
              <h3 className="font-bold mb-1">For Merchants</h3>
              <p className="text-sm text-indigo-200 opacity-80">Effortless sales, inventory, and automated tax reporting.</p>
            </div>
            <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/10">
              <ShieldCheck className="w-6 h-6 mb-3 text-indigo-200" />
              <h3 className="font-bold mb-1">For Government</h3>
              <p className="text-sm text-indigo-200 opacity-80">Real-time oversight, fraud detection, and instant VAT collection.</p>
            </div>
          </div>
        </div>
      </div>

      <div className="w-full md:w-1/2 lg:w-2/5 flex items-center justify-center p-8 lg:p-16">
        <div className="w-full max-w-md animate-enter" style={{ animationDelay: "0.2s" }}>
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold font-display text-foreground mb-2">Welcome Back</h2>
            <p className="text-muted-foreground">Sign in to access your dashboard</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                data-testid="input-email"
                autoComplete="email"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  data-testid="input-password"
                  autoComplete="current-password"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-0"
                  onClick={() => setShowPassword(!showPassword)}
                  data-testid="button-toggle-password"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={isLoggingIn}
              data-testid="button-login"
            >
              {isLoggingIn ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign In
                  <ChevronRight className="ml-2 h-4 w-4" />
                </>
              )}
            </Button>
          </form>
          
          <div className="relative my-8">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border"></span>
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-muted-foreground">Or verify a receipt</span>
            </div>
          </div>

          <div className="bg-secondary/50 rounded-xl p-6 text-center border border-border">
            <p className="text-sm text-muted-foreground mb-4">Have a receipt code?</p>
            <a href="/verify" className="inline-block px-6 py-2 rounded-lg bg-white border border-border text-foreground text-sm font-medium hover:bg-gray-50 transition-colors dark:bg-background dark:hover:bg-accent" data-testid="link-verify-receipt">
              Verify Receipt
            </a>
          </div>

          <div className="mt-6 text-center">
            <p className="text-sm text-muted-foreground">
              New merchant?{" "}
              <a href="/register" className="text-primary font-medium hover:underline" data-testid="link-register">
                Register your business
              </a>
            </p>
          </div>
          
          <p className="mt-4 text-center text-xs text-muted-foreground">
            By continuing, you agree to our Terms of Service and Privacy Policy.
          </p>
        </div>
      </div>
    </div>
  );
}
