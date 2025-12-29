// Twilio SMS Service - Using Replit Twilio Integration
import twilio from 'twilio';

let connectionSettings: any;

async function getCredentials() {
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY 
    ? 'repl ' + process.env.REPL_IDENTITY 
    : process.env.WEB_REPL_RENEWAL 
    ? 'depl ' + process.env.WEB_REPL_RENEWAL 
    : null;

  if (!xReplitToken) {
    throw new Error('X_REPLIT_TOKEN not found for repl/depl');
  }

  connectionSettings = await fetch(
    'https://' + hostname + '/api/v2/connection?include_secrets=true&connector_names=twilio',
    {
      headers: {
        'Accept': 'application/json',
        'X_REPLIT_TOKEN': xReplitToken
      }
    }
  ).then(res => res.json()).then(data => data.items?.[0]);

  if (!connectionSettings || (!connectionSettings.settings.account_sid || !connectionSettings.settings.api_key || !connectionSettings.settings.api_key_secret)) {
    throw new Error('Twilio not connected');
  }
  return {
    accountSid: connectionSettings.settings.account_sid,
    apiKey: connectionSettings.settings.api_key,
    apiKeySecret: connectionSettings.settings.api_key_secret,
    phoneNumber: connectionSettings.settings.phone_number
  };
}

export async function getTwilioClient() {
  const { accountSid, apiKey, apiKeySecret } = await getCredentials();
  console.log("Twilio credentials:", { 
    accountSid: accountSid?.substring(0, 5) + "...", 
    apiKey: apiKey?.substring(0, 5) + "...",
    hasSecret: !!apiKeySecret
  });
  
  // When using API Key authentication, pass apiKey as username, apiKeySecret as password
  // and accountSid in the options
  const client = twilio(apiKey, apiKeySecret, { accountSid });
  return client;
}

export async function getTwilioFromPhoneNumber() {
  const { phoneNumber } = await getCredentials();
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
  const client = await getTwilioClient();
  const fromNumber = await getTwilioFromPhoneNumber();
  const formattedTo = formatPhoneNumber(to);
  
  console.log(`Sending SMS via Twilio to ${formattedTo}`);
  
  await client.messages.create({
    body: message,
    from: fromNumber,
    to: formattedTo
  });
  
  console.log(`SMS sent successfully to ${formattedTo}`);
}

export async function sendReceiptNotification(
  phone: string,
  receiptNo: string,
  total: number,
  merchantName: string
): Promise<void> {
  const message = `RAVAS E-Receipt\nReceipt: ${receiptNo}\nTotal: ETB ${total.toLocaleString()}\nFrom: ${merchantName}\nVerify: ravas.com.et/verify/${receiptNo}`;
  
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
