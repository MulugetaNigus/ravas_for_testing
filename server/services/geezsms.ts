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
  
  // GeezSMS sender_id - can be set via environment variable
  // Set GEEZSMS_SENDER_ID to your registered sender ID from GeezSMS dashboard
  const senderId = process.env.GEEZSMS_SENDER_ID;
  
  const payload: any = {
    phone: formattedPhone,
    msg: params.message,
  };
  
  // Only include sender_id if it's a valid numeric ID
  // GeezSMS requires sender_id to be an integer (the numeric ID from dashboard, not the name)
  if (senderId) {
    const numericId = parseInt(senderId);
    if (!isNaN(numericId)) {
      payload.sender_id = numericId;
    }
    // If sender_id is not numeric (like "TINA"), we skip it and use the default sender
  }
  
  console.log("GeezSMS request:", JSON.stringify(payload));
  
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000); // 10 second timeout
  
  let response;
  try {
    response = await fetch(`${GEEZSMS_BASE_URL}/send`, {
      method: "POST",
      headers: {
        "X-GeezSMS-Key": getApiKey(),
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }

  const responseText = await response.text();
  console.log("GeezSMS response:", responseText);
  
  // Check for API errors in the response body (GeezSMS may return 200 with error)
  try {
    const jsonResponse = JSON.parse(responseText);
    if (jsonResponse.error === true || jsonResponse.status === "error") {
      console.error("GeezSMS API error:", jsonResponse);
      throw new Error(jsonResponse.msg || jsonResponse.message || "Failed to send SMS");
    }
    return jsonResponse;
  } catch (parseError) {
    if (!response.ok) {
      console.error("GeezSMS send error:", responseText);
      throw new Error("Failed to send SMS");
    }
    return { status: "success", message: responseText };
  }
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
