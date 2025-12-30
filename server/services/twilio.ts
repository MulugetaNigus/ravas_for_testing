// Twilio SMS Service - Using manual secrets
import twilio from 'twilio';

function getTwilioClient() {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  
  if (!accountSid || !authToken) {
    throw new Error('Twilio credentials not configured');
  }
  
  return twilio(accountSid, authToken);
}

function getTwilioPhoneNumber(): string {
  const phoneNumber = process.env.TWILIO_PHONE_NUMBER;
  if (!phoneNumber) {
    throw new Error('Twilio phone number not configured');
  }
  return phoneNumber;
}

function formatPhoneNumber(phone: string): string {
  let cleaned = phone.replace(/\D/g, "");
  
  if (cleaned.startsWith("0")) {
    cleaned = "+251" + cleaned.substring(1);
  } else if (cleaned.startsWith("251")) {
    cleaned = "+" + cleaned;
  } else if (!cleaned.startsWith("+")) {
    cleaned = "+251" + cleaned;
  }
  
  return cleaned;
}

export async function sendSMS(to: string, message: string): Promise<void> {
  const client = getTwilioClient();
  const fromNumber = getTwilioPhoneNumber();
  const formattedTo = formatPhoneNumber(to);
  
  console.log(`Sending SMS via Twilio to ${formattedTo} from ${fromNumber}`);
  
  const result = await client.messages.create({
    body: message,
    from: fromNumber,
    to: formattedTo
  });
  
  console.log(`SMS sent successfully to ${formattedTo}, SID: ${result.sid}`);
}

export async function sendReceiptNotification(
  phone: string,
  receiptNo: string,
  total: number,
  merchantName: string,
  baseUrl?: string
): Promise<void> {
  const verifyUrl = baseUrl ? `${baseUrl}/public/receipt/${receiptNo}` : `https://ravas.com.et/public/receipt/${receiptNo}`;
  const message = `RAVAS E-Receipt\nReceipt: ${receiptNo}\nTotal: ETB ${total.toLocaleString()}\nFrom: ${merchantName}\nView Receipt: ${verifyUrl}`;
  
  try {
    await sendSMS(phone, message);
    console.log(`Receipt SMS sent to ${phone} for ${receiptNo}`);
  } catch (error) {
    console.error("Failed to send receipt SMS:", error);
    throw error;
  }
}

export async function sendWelcomeSMS(phone: string, businessName: string, tempPassword: string): Promise<void> {
  const message = `Welcome to RAVAS! Your merchant account for ${businessName} has been created. Temporary password: ${tempPassword}. Please login and change your password.`;
  
  try {
    await sendSMS(phone, message);
    console.log(`Welcome SMS sent to ${phone}`);
  } catch (error) {
    console.error("Failed to send welcome SMS:", error);
    throw error;
  }
}

export async function sendMerchantCredentialsSMS(
  phone: string,
  email: string,
  password: string,
  loginUrl: string
): Promise<void> {
  const message = `RAVAS Merchant Account Created!\n\nLogin URL: ${loginUrl}\nEmail: ${email}\nPassword: ${password}\n\nPlease login and change your password.`;
  
  try {
    await sendSMS(phone, message);
    console.log(`Credentials SMS sent to ${phone}`);
  } catch (error) {
    console.error("Failed to send credentials SMS:", error);
    throw error;
  }
}
