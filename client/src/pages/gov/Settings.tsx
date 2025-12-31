import { useState } from "react";
import { Sidebar } from "@/components/Sidebar";
import { BottomNav } from "@/components/BottomNav";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Settings, CreditCard, MessageSquare, Loader2, Eye, EyeOff, Check, Save } from "lucide-react";

type CredentialStatus = {
  chapa: {
    secretKey: boolean;
    publicKey: boolean;
    webhookSecret: boolean;
    encryptionKey: boolean;
  };
  twilio: {
    accountSid: boolean;
    authToken: boolean;
    phoneNumber: boolean;
  };
  geezsms: {
    apiKey: boolean;
    senderId: boolean;
  };
};

export default function GovSettingsPage() {
  const { toast } = useToast();
  
  const [chapaSecretKey, setChapaSecretKey] = useState("");
  const [chapaPublicKey, setChapaPublicKey] = useState("");
  const [chapaWebhookSecret, setChapaWebhookSecret] = useState("");
  const [chapaEncryptionKey, setChapaEncryptionKey] = useState("");
  
  const [twilioAccountSid, setTwilioAccountSid] = useState("");
  const [twilioAuthToken, setTwilioAuthToken] = useState("");
  const [twilioPhoneNumber, setTwilioPhoneNumber] = useState("");
  
  const [geezsmsApiKey, setGeezsmsApiKey] = useState("");
  const [geezsmsSenderId, setGeezsmsSenderId] = useState("");
  
  const [showChapaSecret, setShowChapaSecret] = useState(false);
  const [showTwilioToken, setShowTwilioToken] = useState(false);
  const [showGeezsmsKey, setShowGeezsmsKey] = useState(false);

  const { data: credentialStatus, isLoading } = useQuery<CredentialStatus>({
    queryKey: ["/api/gov/settings/credentials"],
  });

  const updateChapaMutation = useMutation({
    mutationFn: async (data: { secretKey?: string; publicKey?: string; webhookSecret?: string; encryptionKey?: string }) => {
      return apiRequest("POST", "/api/gov/settings/chapa", data);
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Chapa credentials updated successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/gov/settings/credentials"] });
      setChapaSecretKey("");
      setChapaPublicKey("");
      setChapaWebhookSecret("");
      setChapaEncryptionKey("");
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update Chapa credentials", variant: "destructive" });
    },
  });

  const updateTwilioMutation = useMutation({
    mutationFn: async (data: { accountSid?: string; authToken?: string; phoneNumber?: string }) => {
      return apiRequest("POST", "/api/gov/settings/twilio", data);
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Twilio credentials updated successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/gov/settings/credentials"] });
      setTwilioAccountSid("");
      setTwilioAuthToken("");
      setTwilioPhoneNumber("");
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update Twilio credentials", variant: "destructive" });
    },
  });

  const updateGeezsmsMutation = useMutation({
    mutationFn: async (data: { apiKey?: string; senderId?: string }) => {
      return apiRequest("POST", "/api/gov/settings/geezsms", data);
    },
    onSuccess: () => {
      toast({ title: "Success", description: "GeezSMS credentials updated successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/gov/settings/credentials"] });
      setGeezsmsApiKey("");
      setGeezsmsSenderId("");
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update GeezSMS credentials", variant: "destructive" });
    },
  });

  const handleSaveChapa = () => {
    const data: { secretKey?: string; publicKey?: string; webhookSecret?: string; encryptionKey?: string } = {};
    if (chapaSecretKey.trim()) data.secretKey = chapaSecretKey.trim();
    if (chapaPublicKey.trim()) data.publicKey = chapaPublicKey.trim();
    if (chapaWebhookSecret.trim()) data.webhookSecret = chapaWebhookSecret.trim();
    if (chapaEncryptionKey.trim()) data.encryptionKey = chapaEncryptionKey.trim();
    
    if (Object.keys(data).length === 0) {
      toast({ title: "No changes", description: "Please enter at least one credential to update", variant: "destructive" });
      return;
    }
    updateChapaMutation.mutate(data);
  };

  const handleSaveTwilio = () => {
    const data: { accountSid?: string; authToken?: string; phoneNumber?: string } = {};
    if (twilioAccountSid.trim()) data.accountSid = twilioAccountSid.trim();
    if (twilioAuthToken.trim()) data.authToken = twilioAuthToken.trim();
    if (twilioPhoneNumber.trim()) data.phoneNumber = twilioPhoneNumber.trim();
    
    if (Object.keys(data).length === 0) {
      toast({ title: "No changes", description: "Please enter at least one credential to update", variant: "destructive" });
      return;
    }
    updateTwilioMutation.mutate(data);
  };

  const handleSaveGeezsms = () => {
    const data: { apiKey?: string; senderId?: string } = {};
    if (geezsmsApiKey.trim()) data.apiKey = geezsmsApiKey.trim();
    if (geezsmsSenderId.trim()) data.senderId = geezsmsSenderId.trim();
    
    if (Object.keys(data).length === 0) {
      toast({ title: "No changes", description: "Please enter at least one credential to update", variant: "destructive" });
      return;
    }
    updateGeezsmsMutation.mutate(data);
  };

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar role="gov" />
      
      <main className="flex-1 md:ml-64 p-4 md:p-8 pb-20 md:pb-8 overflow-y-auto">
        <div className="max-w-4xl mx-auto space-y-6">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2" data-testid="text-page-title">
              <Settings className="w-6 h-6" />
              System Settings
            </h1>
            <p className="text-muted-foreground">Manage payment gateway and SMS service credentials</p>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-primary/10 rounded-lg">
                        <CreditCard className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <CardTitle>Chapa Payment Gateway</CardTitle>
                        <CardDescription>Configure Chapa payment processing credentials</CardDescription>
                      </div>
                    </div>
                    <Badge variant={credentialStatus?.chapa?.secretKey ? "default" : "secondary"}>
                      {credentialStatus?.chapa?.secretKey ? "Configured" : "Not Configured"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="chapa-secret">Secret Key</Label>
                      <div className="relative">
                        <Input
                          id="chapa-secret"
                          type={showChapaSecret ? "text" : "password"}
                          placeholder={credentialStatus?.chapa?.secretKey ? "********" : "Enter secret key"}
                          value={chapaSecretKey}
                          onChange={(e) => setChapaSecretKey(e.target.value)}
                          data-testid="input-chapa-secret"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="absolute right-0 top-0"
                          onClick={() => setShowChapaSecret(!showChapaSecret)}
                          data-testid="button-toggle-chapa-secret"
                        >
                          {showChapaSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </Button>
                      </div>
                      {credentialStatus?.chapa?.secretKey && (
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Check className="w-3 h-3 text-green-500" /> Currently set
                        </p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="chapa-public">Public Key</Label>
                      <Input
                        id="chapa-public"
                        type="text"
                        placeholder={credentialStatus?.chapa?.publicKey ? "********" : "Enter public key"}
                        value={chapaPublicKey}
                        onChange={(e) => setChapaPublicKey(e.target.value)}
                        data-testid="input-chapa-public"
                      />
                      {credentialStatus?.chapa?.publicKey && (
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Check className="w-3 h-3 text-green-500" /> Currently set
                        </p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="chapa-webhook">Webhook Secret</Label>
                      <Input
                        id="chapa-webhook"
                        type="password"
                        placeholder={credentialStatus?.chapa?.webhookSecret ? "********" : "Enter webhook secret"}
                        value={chapaWebhookSecret}
                        onChange={(e) => setChapaWebhookSecret(e.target.value)}
                        data-testid="input-chapa-webhook"
                      />
                      {credentialStatus?.chapa?.webhookSecret && (
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Check className="w-3 h-3 text-green-500" /> Currently set
                        </p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="chapa-encryption">Encryption Key</Label>
                      <Input
                        id="chapa-encryption"
                        type="password"
                        placeholder={credentialStatus?.chapa?.encryptionKey ? "********" : "Enter encryption key"}
                        value={chapaEncryptionKey}
                        onChange={(e) => setChapaEncryptionKey(e.target.value)}
                        data-testid="input-chapa-encryption"
                      />
                      {credentialStatus?.chapa?.encryptionKey && (
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Check className="w-3 h-3 text-green-500" /> Currently set
                        </p>
                      )}
                    </div>
                  </div>
                  <Button 
                    onClick={handleSaveChapa} 
                    disabled={updateChapaMutation.isPending}
                    data-testid="button-save-chapa"
                  >
                    {updateChapaMutation.isPending ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4 mr-2" />
                    )}
                    Save Chapa Settings
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-primary/10 rounded-lg">
                        <MessageSquare className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <CardTitle>Twilio SMS Service</CardTitle>
                        <CardDescription>Configure Twilio for SMS notifications</CardDescription>
                      </div>
                    </div>
                    <Badge variant={credentialStatus?.twilio?.accountSid ? "default" : "secondary"}>
                      {credentialStatus?.twilio?.accountSid ? "Configured" : "Not Configured"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="twilio-sid">Account SID</Label>
                      <Input
                        id="twilio-sid"
                        type="text"
                        placeholder={credentialStatus?.twilio?.accountSid ? "********" : "Enter Account SID"}
                        value={twilioAccountSid}
                        onChange={(e) => setTwilioAccountSid(e.target.value)}
                        data-testid="input-twilio-sid"
                      />
                      {credentialStatus?.twilio?.accountSid && (
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Check className="w-3 h-3 text-green-500" /> Currently set
                        </p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="twilio-token">Auth Token</Label>
                      <div className="relative">
                        <Input
                          id="twilio-token"
                          type={showTwilioToken ? "text" : "password"}
                          placeholder={credentialStatus?.twilio?.authToken ? "********" : "Enter Auth Token"}
                          value={twilioAuthToken}
                          onChange={(e) => setTwilioAuthToken(e.target.value)}
                          data-testid="input-twilio-token"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="absolute right-0 top-0"
                          onClick={() => setShowTwilioToken(!showTwilioToken)}
                          data-testid="button-toggle-twilio-token"
                        >
                          {showTwilioToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </Button>
                      </div>
                      {credentialStatus?.twilio?.authToken && (
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Check className="w-3 h-3 text-green-500" /> Currently set
                        </p>
                      )}
                    </div>
                    <div className="space-y-2 sm:col-span-2">
                      <Label htmlFor="twilio-phone">Phone Number</Label>
                      <Input
                        id="twilio-phone"
                        type="tel"
                        placeholder={credentialStatus?.twilio?.phoneNumber ? "********" : "Enter Twilio Phone Number"}
                        value={twilioPhoneNumber}
                        onChange={(e) => setTwilioPhoneNumber(e.target.value)}
                        data-testid="input-twilio-phone"
                      />
                      {credentialStatus?.twilio?.phoneNumber && (
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Check className="w-3 h-3 text-green-500" /> Currently set
                        </p>
                      )}
                    </div>
                  </div>
                  <Button 
                    onClick={handleSaveTwilio} 
                    disabled={updateTwilioMutation.isPending}
                    data-testid="button-save-twilio"
                  >
                    {updateTwilioMutation.isPending ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4 mr-2" />
                    )}
                    Save Twilio Settings
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-primary/10 rounded-lg">
                        <MessageSquare className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <CardTitle>GeezSMS Service</CardTitle>
                        <CardDescription>Configure GeezSMS for local SMS notifications</CardDescription>
                      </div>
                    </div>
                    <Badge variant={credentialStatus?.geezsms?.apiKey ? "default" : "secondary"}>
                      {credentialStatus?.geezsms?.apiKey ? "Configured" : "Not Configured"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="geezsms-key">API Key</Label>
                      <div className="relative">
                        <Input
                          id="geezsms-key"
                          type={showGeezsmsKey ? "text" : "password"}
                          placeholder={credentialStatus?.geezsms?.apiKey ? "********" : "Enter API Key"}
                          value={geezsmsApiKey}
                          onChange={(e) => setGeezsmsApiKey(e.target.value)}
                          data-testid="input-geezsms-key"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="absolute right-0 top-0"
                          onClick={() => setShowGeezsmsKey(!showGeezsmsKey)}
                          data-testid="button-toggle-geezsms-key"
                        >
                          {showGeezsmsKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </Button>
                      </div>
                      {credentialStatus?.geezsms?.apiKey && (
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Check className="w-3 h-3 text-green-500" /> Currently set
                        </p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="geezsms-sender">Sender ID</Label>
                      <Input
                        id="geezsms-sender"
                        type="text"
                        placeholder={credentialStatus?.geezsms?.senderId ? "********" : "Enter Sender ID"}
                        value={geezsmsSenderId}
                        onChange={(e) => setGeezsmsSenderId(e.target.value)}
                        data-testid="input-geezsms-sender"
                      />
                      {credentialStatus?.geezsms?.senderId && (
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Check className="w-3 h-3 text-green-500" /> Currently set
                        </p>
                      )}
                    </div>
                  </div>
                  <Button 
                    onClick={handleSaveGeezsms} 
                    disabled={updateGeezsmsMutation.isPending}
                    data-testid="button-save-geezsms"
                  >
                    {updateGeezsmsMutation.isPending ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4 mr-2" />
                    )}
                    Save GeezSMS Settings
                  </Button>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </main>

      <BottomNav role="gov" />
    </div>
  );
}
