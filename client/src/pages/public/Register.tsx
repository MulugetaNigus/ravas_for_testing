import { useState } from "react";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Building2, Check, ArrowRight, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const subscriptionTiers = [
  { 
    id: "small", 
    name: "Small Business", 
    price: 100, 
    description: "For small shops and services",
    features: ["Up to 100 transactions/month", "Basic reporting", "SMS receipts"]
  },
  { 
    id: "medium", 
    name: "Medium Business", 
    price: 500, 
    description: "For growing businesses",
    features: ["Up to 1,000 transactions/month", "Advanced reporting", "SMS + Email receipts", "Priority support"]
  },
  { 
    id: "large", 
    name: "Large Business", 
    price: 1000, 
    description: "For enterprises",
    features: ["Unlimited transactions", "Full analytics", "All receipt types", "24/7 support", "API access"]
  },
];

export default function RegisterPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [step, setStep] = useState(1);
  const [selectedTier, setSelectedTier] = useState<string>("small");
  const [formData, setFormData] = useState({
    businessName: "",
    tin: "",
    phone: "",
    email: "",
    address: "",
    city: "",
    region: "",
    ownerFirstName: "",
    ownerLastName: "",
    ownerEmail: "",
    ownerPassword: "",
  });

  const registerMutation = useMutation({
    mutationFn: async (data: typeof formData & { subscriptionTier: string }) => {
      const response = await apiRequest("POST", "/api/merchant/register", data);
      return response.json();
    },
    onSuccess: (data) => {
      if (data.paymentUrl) {
        window.location.href = data.paymentUrl;
      } else {
        toast({
          title: "Registration Submitted",
          description: "Your application is pending approval.",
        });
        setLocation("/");
      }
    },
    onError: (error: any) => {
      toast({
        title: "Registration Failed",
        description: error.message || "Please try again",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = () => {
    if (!formData.businessName || !formData.tin || !formData.phone || !formData.ownerEmail || !formData.ownerPassword) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }
    registerMutation.mutate({ ...formData, subscriptionTier: selectedTier });
  };

  const selectedTierData = subscriptionTiers.find(t => t.id === selectedTier);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-4xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-4">
            <div className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center text-primary-foreground">
              <Building2 className="w-6 h-6" />
            </div>
            <h1 className="text-3xl font-display font-bold">RAVAS</h1>
          </div>
          <h2 className="text-xl font-semibold mb-2">Merchant Registration</h2>
          <p className="text-muted-foreground">Register your business for VAT e-receipt system</p>
        </div>

        {/* Progress Steps */}
        <div className="flex items-center justify-center gap-4 mb-8">
          {[1, 2, 3].map((s) => (
            <div key={s} className="flex items-center gap-2">
              <div className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold",
                step >= s ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"
              )}>
                {step > s ? <Check className="w-4 h-4" /> : s}
              </div>
              {s < 3 && <div className={cn("w-12 h-1 rounded", step > s ? "bg-primary" : "bg-secondary")} />}
            </div>
          ))}
        </div>

        {/* Step 1: Select Subscription */}
        {step === 1 && (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold text-center">Choose Your Subscription Plan</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {subscriptionTiers.map((tier) => (
                <Card 
                  key={tier.id}
                  className={cn(
                    "cursor-pointer transition-all",
                    selectedTier === tier.id ? "border-primary ring-2 ring-primary/20" : "hover:border-primary/50"
                  )}
                  onClick={() => setSelectedTier(tier.id)}
                  data-testid={`card-tier-${tier.id}`}
                >
                  <CardHeader className="pb-4">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">{tier.name}</CardTitle>
                      {selectedTier === tier.id && (
                        <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center">
                          <Check className="w-4 h-4 text-primary-foreground" />
                        </div>
                      )}
                    </div>
                    <CardDescription>{tier.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-primary mb-4">
                      ETB {tier.price}<span className="text-sm text-muted-foreground font-normal">/year</span>
                    </div>
                    <ul className="space-y-2">
                      {tier.features.map((feature, i) => (
                        <li key={i} className="flex items-center gap-2 text-sm">
                          <Check className="w-4 h-4 text-green-500" />
                          {feature}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              ))}
            </div>
            <div className="flex justify-center">
              <Button onClick={() => setStep(2)} className="gap-2" data-testid="button-next-step1">
                Continue <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}

        {/* Step 2: Business Information */}
        {step === 2 && (
          <Card>
            <CardHeader>
              <CardTitle>Business Information</CardTitle>
              <CardDescription>Enter your business details for VAT registration</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="businessName">Business Name *</Label>
                  <Input
                    id="businessName"
                    value={formData.businessName}
                    onChange={(e) => setFormData({...formData, businessName: e.target.value})}
                    placeholder="Your Business Name"
                    data-testid="input-business-name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="tin">TIN (Tax ID) *</Label>
                  <Input
                    id="tin"
                    value={formData.tin}
                    onChange={(e) => setFormData({...formData, tin: e.target.value})}
                    placeholder="0000000000"
                    data-testid="input-tin"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number *</Label>
                  <Input
                    id="phone"
                    value={formData.phone}
                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                    placeholder="0912345678"
                    data-testid="input-phone"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Business Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                    placeholder="business@example.com"
                    data-testid="input-email"
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="address">Address</Label>
                  <Input
                    id="address"
                    value={formData.address}
                    onChange={(e) => setFormData({...formData, address: e.target.value})}
                    placeholder="Street address"
                    data-testid="input-address"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="city">City</Label>
                  <Input
                    id="city"
                    value={formData.city}
                    onChange={(e) => setFormData({...formData, city: e.target.value})}
                    placeholder="Addis Ababa"
                    data-testid="input-city"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="region">Region</Label>
                  <Input
                    id="region"
                    value={formData.region}
                    onChange={(e) => setFormData({...formData, region: e.target.value})}
                    placeholder="Oromia"
                    data-testid="input-region"
                  />
                </div>
              </div>
              <div className="flex justify-between pt-4">
                <Button variant="outline" onClick={() => setStep(1)} data-testid="button-back-step2">
                  Back
                </Button>
                <Button onClick={() => setStep(3)} className="gap-2" data-testid="button-next-step2">
                  Continue <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 3: Owner Account */}
        {step === 3 && (
          <Card>
            <CardHeader>
              <CardTitle>Owner Account</CardTitle>
              <CardDescription>Create your login credentials</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="ownerFirstName">First Name</Label>
                  <Input
                    id="ownerFirstName"
                    value={formData.ownerFirstName}
                    onChange={(e) => setFormData({...formData, ownerFirstName: e.target.value})}
                    placeholder="John"
                    data-testid="input-owner-firstname"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ownerLastName">Last Name</Label>
                  <Input
                    id="ownerLastName"
                    value={formData.ownerLastName}
                    onChange={(e) => setFormData({...formData, ownerLastName: e.target.value})}
                    placeholder="Doe"
                    data-testid="input-owner-lastname"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ownerEmail">Login Email *</Label>
                  <Input
                    id="ownerEmail"
                    type="email"
                    value={formData.ownerEmail}
                    onChange={(e) => setFormData({...formData, ownerEmail: e.target.value})}
                    placeholder="you@example.com"
                    data-testid="input-owner-email"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ownerPassword">Password *</Label>
                  <Input
                    id="ownerPassword"
                    type="password"
                    value={formData.ownerPassword}
                    onChange={(e) => setFormData({...formData, ownerPassword: e.target.value})}
                    placeholder="Create a strong password"
                    data-testid="input-owner-password"
                  />
                </div>
              </div>

              {/* Summary */}
              <div className="mt-6 p-4 bg-secondary/30 rounded-xl">
                <h4 className="font-semibold mb-2">Order Summary</h4>
                <div className="flex justify-between items-center">
                  <span>{selectedTierData?.name} - Annual Subscription</span>
                  <span className="font-bold text-lg">ETB {selectedTierData?.price}</span>
                </div>
              </div>

              <div className="flex justify-between pt-4">
                <Button variant="outline" onClick={() => setStep(2)} data-testid="button-back-step3">
                  Back
                </Button>
                <Button 
                  onClick={handleSubmit} 
                  disabled={registerMutation.isPending}
                  className="gap-2"
                  data-testid="button-submit-registration"
                >
                  {registerMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>Pay & Register</>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="text-center mt-6">
          <p className="text-sm text-muted-foreground">
            Already have an account?{" "}
            <button onClick={() => setLocation("/")} className="text-primary hover:underline">
              Sign in
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
