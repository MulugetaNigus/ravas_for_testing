const GEEZSMS_BASE_URL = "https://api.geezsms.com/api/v1/sms";

interface SendSMSParams {
  phone: string;
  message: string;
  senderId?: string;
}

interface SendSMSResponse {
  status: string;
  message: string;
  data?: any;
}

function getApiKey(): string {
  const key = process.env.GEEZSMS_API_KEY;
  if (!key) {
    throw new Error("GEEZSMS_API_KEY is not configured");
  }
  return key;
}

function formatPhoneNumber(phone: string): string {
  let cleaned = phone.replace(/\D/g, "");
  
  if (cleaned.startsWith("0")) {
    cleaned = "251" + cleaned.substring(1);
  } else if (!cleaned.startsWith("251")) {
    cleaned = "251" + cleaned;
  }
  
  return cleaned;
}

export async function sendSMS(params: SendSMSParams): Promise<SendSMSResponse> {
  const formattedPhone = formatPhoneNumber(params.phone);
  
  const response = await fetch(`${GEEZSMS_BASE_URL}/send`, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${getApiKey()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      phone: formattedPhone,
      msg: params.message,
      sender_id: params.senderId || "RAVAS",
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    console.error("GeezSMS send error:", error);
    throw new Error("Failed to send SMS");
  }

  return response.json();
}

export async function sendReceiptNotification(
  phone: string,
  receiptNo: string,
  total: number,
  merchantName: string
): Promise<void> {
  const message = `RAVAS E-Receipt\nReceipt: ${receiptNo}\nTotal: ETB ${total.toLocaleString()}\nFrom: ${merchantName}\nVerify: ravas.com.et/verify/${receiptNo}`;
  
  try {
    await sendSMS({
      phone,
      message,
    });
    console.log(`SMS sent to ${phone} for receipt ${receiptNo}`);
  } catch (error) {
    console.error("Failed to send receipt SMS:", error);
  }
}

export async function sendOTP(phone: string, otp: string): Promise<void> {
  const message = `Your RAVAS verification code is: ${otp}. Valid for 5 minutes.`;
  
  await sendSMS({
    phone,
    message,
  });
}
