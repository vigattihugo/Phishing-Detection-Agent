import type { EmailProvider, RawEmailMessage } from "../types.js";
import { headersFromArray } from "./normalize.js";

interface OutlookListResponse {
  value?: OutlookMessage[];
}

interface OutlookMessage {
  id: string;
  subject?: string;
  body?: { content?: string; contentType?: string };
  toRecipients?: Array<{ emailAddress?: { address?: string } }>;
  internetMessageHeaders?: Array<{ name: string; value: string }>;
}

export class OutlookProvider implements EmailProvider {
  constructor(private readonly accessToken: string) {}

  async poll(): Promise<RawEmailMessage[]> {
    const response = await this.request<OutlookListResponse>(
      "/v1.0/me/messages?$top=10&$select=id,subject,body,toRecipients,internetMessageHeaders",
    );

    return (response.value ?? []).map((message) => ({
      provider: "outlook",
      id: message.id,
      subject: message.subject,
      recipient: message.toRecipients?.[0]?.emailAddress?.address,
      htmlBody: message.body?.contentType?.toLowerCase() === "html" ? message.body.content : undefined,
      textBody: message.body?.contentType?.toLowerCase() === "text" ? message.body.content : undefined,
      headers: headersFromArray(message.internetMessageHeaders ?? []),
    }));
  }

  private async request<T>(path: string): Promise<T> {
    const response = await fetch(`https://graph.microsoft.com${path}`, {
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`Microsoft Graph failed: ${response.status} ${await response.text()}`);
    }

    return response.json() as Promise<T>;
  }
}
