import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle, Loader2, XCircle, Clock, ArrowRight } from "lucide-react";

export default function PaymentSuccessPage() {
  const [, setLocation] = useLocation();
  const [status, setStatus] = useState<"loading" | "success" | "pending" | "error">("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const txRef = params.get("tx_ref");
    const chapaStatus = params.get("status");
    
    if (chapaStatus === "success" || chapaStatus === "successful") {
      setStatus("success");
      setMessage("Your subscription payment was successful! Your registration is now pending government approval.");
    } else if (chapaStatus === "pending") {
      setStatus("pending");
      setMessage("Your payment is being processed. Please wait while we confirm your transaction.");
    } else if (txRef) {
      setStatus("success");
      setMessage("Thank you for your payment. Your registration is pending approval.");
    } else {
      setStatus("pending");
      setMessage("Checking payment status...");
    }
  }, []);

  const handleContinue = () => {
    setLocation("/");
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          {status === "loading" && (
            <div className="mx-auto mb-4 p-4 bg-muted rounded-full w-fit">
              <Loader2 className="w-12 h-12 animate-spin text-primary" />
            </div>
          )}
          {status === "success" && (
            <div className="mx-auto mb-4 p-4 bg-green-100 dark:bg-green-900 rounded-full w-fit">
              <CheckCircle className="w-12 h-12 text-green-600 dark:text-green-400" />
            </div>
          )}
          {status === "pending" && (
            <div className="mx-auto mb-4 p-4 bg-yellow-100 dark:bg-yellow-900 rounded-full w-fit">
              <Clock className="w-12 h-12 text-yellow-600 dark:text-yellow-400" />
            </div>
          )}
          {status === "error" && (
            <div className="mx-auto mb-4 p-4 bg-red-100 dark:bg-red-900 rounded-full w-fit">
              <XCircle className="w-12 h-12 text-red-600 dark:text-red-400" />
            </div>
          )}
          
          <CardTitle className="text-2xl" data-testid="text-payment-status">
            {status === "success" && "Payment Successful!"}
            {status === "pending" && "Payment Processing"}
            {status === "loading" && "Processing..."}
            {status === "error" && "Payment Issue"}
          </CardTitle>
          <CardDescription className="text-base mt-2" data-testid="text-payment-message">
            {message}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {status === "success" && (
            <div className="bg-muted p-4 rounded-lg text-sm space-y-2">
              <p className="font-medium">What happens next?</p>
              <ul className="list-disc list-inside text-muted-foreground space-y-1">
                <li>Government admins will review your registration</li>
                <li>You will receive an SMS notification once approved</li>
                <li>After approval, you can log in and start using RAVAS</li>
              </ul>
            </div>
          )}
          
          <Button 
            onClick={handleContinue} 
            className="w-full"
            data-testid="button-continue"
          >
            Continue to Login
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
