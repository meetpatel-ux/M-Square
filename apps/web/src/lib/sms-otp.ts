export type OtpDeliveryMode = "SMS" | "PREVIEW";

export function isSmsGatewayConfigured(): boolean {
  return Boolean(
    process.env.FAST2SMS_API_KEY?.trim() ||
      process.env.MSG91_AUTH_KEY?.trim() ||
      process.env.SMS_OTP_API_KEY?.trim()
  );
}

export async function dispatchOtpSms(
  cleanTenDigitPhone: string,
  otp: string
): Promise<{ mode: OtpDeliveryMode; provider: string }> {
  const providerPref = (process.env.SMS_PROVIDER || "fast2sms").toLowerCase();
  const msg91Key = process.env.MSG91_AUTH_KEY?.trim();
  const msg91TemplateId = process.env.MSG91_TEMPLATE_ID?.trim();
  const fast2SmsKey =
    process.env.FAST2SMS_API_KEY?.trim() ||
    (providerPref !== "msg91" ? process.env.SMS_OTP_API_KEY?.trim() : undefined);

  if (providerPref === "msg91" && msg91Key && msg91TemplateId) {
    const res = await fetch("https://control.msg91.com/api/v5/otp", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        authkey: msg91Key,
      },
      body: JSON.stringify({
        template_id: msg91TemplateId,
        mobile: `91${cleanTenDigitPhone}`,
        otp,
      }),
    });
    if (!res.ok) {
      throw new Error(`MSG91 SMS failed with HTTP ${res.status}`);
    }
    return { mode: "SMS", provider: "msg91" };
  }

  if (fast2SmsKey) {
    const res = await fetch("https://www.fast2sms.com/dev/bulkV2", {
      method: "POST",
      headers: {
        authorization: fast2SmsKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        route: "otp",
        variables_values: otp,
        numbers: cleanTenDigitPhone,
      }),
    });
    if (!res.ok) {
      throw new Error(`Fast2SMS OTP failed with HTTP ${res.status}`);
    }
    return { mode: "SMS", provider: "fast2sms" };
  }

  // Fallback preview mode when no external SMS gateway key is configured yet
  return { mode: "PREVIEW", provider: "preview" };
}
