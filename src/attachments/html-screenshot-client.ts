import type { Attachment } from "../types.js";

interface ScreenshotResponse {
  url?: string;
}

export class HtmlScreenshotClient {
  constructor(
    private readonly userId: string,
    private readonly apiKey: string,
  ) {}

  async render(html: string): Promise<Attachment> {
    const createResponse = await fetch("https://hcti.io/v1/image", {
      method: "POST",
      headers: {
        Authorization: `Basic ${basicAuth(this.userId, this.apiKey)}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ html }),
    });

    if (!createResponse.ok) {
      throw new Error(`Screenshot creation failed: ${createResponse.status} ${await createResponse.text()}`);
    }

    const payload = (await createResponse.json()) as ScreenshotResponse;
    if (!payload.url) throw new Error("Screenshot service did not return an image URL.");

    const imageResponse = await fetch(payload.url, {
      headers: { Authorization: `Basic ${basicAuth(this.userId, this.apiKey)}` },
    });

    if (!imageResponse.ok) {
      throw new Error(`Screenshot download failed: ${imageResponse.status} ${await imageResponse.text()}`);
    }

    return {
      filename: "emailScreenshot.png",
      contentType: imageResponse.headers.get("content-type") || "image/png",
      data: Buffer.from(await imageResponse.arrayBuffer()),
    };
  }
}

function basicAuth(username: string, password: string): string {
  return Buffer.from(`${username}:${password}`).toString("base64");
}
