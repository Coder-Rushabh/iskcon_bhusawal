import { SNSClient, PublishCommand } from "@aws-sdk/client-sns";

const sns = new SNSClient({});

/**
 * Tells a counselee that their yatra payment was verified.
 * Returns one result per channel tried: { channel, ok, error? }.
 * A missing configuration is reported as a failed result, never thrown,
 * so verification itself never fails because a message could not be sent.
 */
export async function sendConfirmation({ mobile, name, yatra, amount, persons }) {
  const channel = process.env.NOTIFY_CHANNEL || "none";
  const vars = { name, yatra, amount: amount.toLocaleString("en-IN"), persons: String(persons) };
  const results = [];
  if (channel === "whatsapp" || channel === "both") results.push(await viaWhatsApp(mobile, vars));
  if (channel === "sms" || channel === "both") results.push(await viaSms(mobile, vars));
  return results;
}

async function viaWhatsApp(mobile, vars) {
  const { WA_TOKEN, WA_PHONE_NUMBER_ID, WA_TEMPLATE, WA_TEMPLATE_LANG } = process.env;
  if (!WA_TOKEN || !WA_PHONE_NUMBER_ID) return { channel: "whatsapp", ok: false, error: "WhatsApp is not configured" };
  try {
    const res = await fetch(`https://graph.facebook.com/v21.0/${WA_PHONE_NUMBER_ID}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${WA_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: `91${mobile}`,
        type: "template",
        template: {
          name: WA_TEMPLATE,
          language: { code: WA_TEMPLATE_LANG || "en" },
          components: [
            {
              type: "body",
              parameters: [vars.name, vars.yatra, vars.amount, vars.persons].map((text) => ({ type: "text", text })),
            },
          ],
        },
      }),
      signal: AbortSignal.timeout(8000),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) return { channel: "whatsapp", ok: false, error: body?.error?.message || `HTTP ${res.status}` };
    return { channel: "whatsapp", ok: true, id: body?.messages?.[0]?.id };
  } catch (err) {
    return { channel: "whatsapp", ok: false, error: err.message };
  }
}

async function viaSms(mobile, vars) {
  const { SMS_SENDER_ID, DLT_ENTITY_ID, DLT_TEMPLATE_ID, SMS_TEMPLATE } = process.env;
  if (!SMS_SENDER_ID || !DLT_ENTITY_ID || !DLT_TEMPLATE_ID) {
    return { channel: "sms", ok: false, error: "SMS (DLT sender/entity/template) is not configured" };
  }
  const message = (SMS_TEMPLATE || "").replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
  try {
    const out = await sns.send(
      new PublishCommand({
        PhoneNumber: `+91${mobile}`,
        Message: message,
        MessageAttributes: {
          "AWS.SNS.SMS.SMSType": { DataType: "String", StringValue: "Transactional" },
          "AWS.SNS.SMS.SenderID": { DataType: "String", StringValue: SMS_SENDER_ID },
          "AWS.MM.SMS.EntityId": { DataType: "String", StringValue: DLT_ENTITY_ID },
          "AWS.MM.SMS.TemplateId": { DataType: "String", StringValue: DLT_TEMPLATE_ID },
        },
      })
    );
    return { channel: "sms", ok: true, id: out.MessageId };
  } catch (err) {
    return { channel: "sms", ok: false, error: err.message };
  }
}
