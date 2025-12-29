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
  
  // GeezSMS shortcode_id - can be set via environment variable
  const shortcodeId = process.env.GEEZSMS_SENDER_ID;
  
  const payload: any = {
    token: getApiKey(),
    phone: formattedPhone,
    msg: params.message,
  };
  
  // Only include shortcode_id if configured
  if (shortcodeId) {
    const numericId = parseInt(shortcodeId);
    if (!isNaN(numericId)) {
      payload.shortcode_id = numericId;
    }
  }
  
  console.log("GeezSMS request:", JSON.stringify({ ...payload, token: "[REDACTED]" }));
  
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000); // 10 second timeout
  
  let response;
  try {
    response = await fetch(`${GEEZSMS_BASE_URL}/send`, {
      method: "POST",
      headers: {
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
