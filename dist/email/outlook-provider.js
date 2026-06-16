import { headersFromArray } from "./normalize.js";
export class OutlookProvider {
    accessToken;
    constructor(accessToken) {
        this.accessToken = accessToken;
    }
    async poll() {
        const response = await this.request("/v1.0/me/messages?$top=10&$select=id,subject,body,toRecipients,internetMessageHeaders");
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
    async request(path) {
        const response = await fetch(`https://graph.microsoft.com${path}`, {
            headers: {
                Authorization: `Bearer ${this.accessToken}`,
                Accept: "application/json",
            },
        });
        if (!response.ok) {
            throw new Error(`Microsoft Graph failed: ${response.status} ${await response.text()}`);
        }
        return response.json();
    }
}
