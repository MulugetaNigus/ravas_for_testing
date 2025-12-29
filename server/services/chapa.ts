const CHAPA_BASE_URL = "https://api.chapa.co/v1";

interface ChapaInitializeParams {
  amount: number;
  email: string;
  firstName: string;
  lastName: string;
  txRef: string;
  callbackUrl: string;
  returnUrl: string;
  phoneNumber?: string;
  customization?: {
    title?: string;
    description?: string;
    logo?: string;
  };
}

interface ChapaInitializeResponse {
  message: string;
  status: string;
  data: {
    checkout_url: string;
  };
}

interface ChapaVerifyResponse {
  message: string;
  status: string;
  data: {
    first_name: string;
    last_name: string;
    email: string;
    currency: string;
    amount: string;
    charge: string;
    mode: string;
    method: string;
    type: string;
    status: string;
    reference: string;
    tx_ref: string;
    created_at: string;
    updated_at: string;
  };
}

function getSecretKey(): string {
  const key = process.env.CHAPA_SECRET_KEY;
  if (!key) {
    throw new Error("CHAPA_SECRET_KEY is not configured");
  }
  return key;
}

export async function initializePayment(params: ChapaInitializeParams): Promise<ChapaInitializeResponse> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000); // 10 second timeout
  
  try {
    const response = await fetch(`${CHAPA_BASE_URL}/transaction/initialize`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${getSecretKey()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: String(params.amount),
        currency: "ETB",
        email: params.email,
        first_name: params.firstName,
        last_name: params.lastName,
        tx_ref: params.txRef,
        callback_url: params.callbackUrl,
        return_url: params.returnUrl,
        phone_number: params.phoneNumber,
        customization: params.customization || {
          title: "RAVAS Payment",
          description: "VAT E-Receipt System Payment",
        },
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const error = await response.text();
      console.error("Chapa initialize error:", error);
      throw new Error("Failed to initialize Chapa payment");
    }

    return response.json();
  } finally {
    clearTimeout(timeout);
  }
}

export async function verifyPayment(txRef: string): Promise<ChapaVerifyResponse> {
  const response = await fetch(`${CHAPA_BASE_URL}/transaction/verify/${txRef}`, {
    method: "GET",
    headers: {
      "Authorization": `Bearer ${getSecretKey()}`,
    },
  });

  if (!response.ok) {
    const error = await response.text();
    console.error("Chapa verify error:", error);
    throw new Error("Failed to verify Chapa payment");
  }

  return response.json();
}

export function generateTxRef(): string {
  return `RAVAS-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}
