import type { Attachment, JiraIssue, PhishingAnalysis, EmailForAnalysis } from "../types.js";

export interface JiraClientConfig {
  baseUrl: string;
  email: string;
  apiToken: string;
  projectKey: string;
  issueType: string;
}

export class JiraClient {
  constructor(private readonly config: JiraClientConfig) {}

  async createIssue(email: EmailForAnalysis, analysis: PhishingAnalysis): Promise<JiraIssue> {
    const classification = analysis.malicious ? "Potentially Malicious" : "Potentially Benign";

    const response = await fetch(`${this.config.baseUrl}/rest/api/3/issue`, {
      method: "POST",
      headers: {
        Authorization: this.authHeader(),
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        fields: {
          project: { key: this.config.projectKey },
          issuetype: { name: this.config.issueType },
          summary: `${classification} - Phishing Email Reported: "${email.subject}"`,
          description: toAdfDescription(email, analysis),
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`Jira issue creation failed: ${response.status} ${await response.text()}`);
    }

    return response.json() as Promise<JiraIssue>;
  }

  async addAttachment(issueKey: string, attachment: Attachment): Promise<void> {
    const form = new FormData();
    form.append(
      "file",
      new Blob([new Uint8Array(attachment.data)], { type: attachment.contentType }),
      attachment.filename,
    );

    const response = await fetch(`${this.config.baseUrl}/rest/api/3/issue/${issueKey}/attachments`, {
      method: "POST",
      headers: {
        Authorization: this.authHeader(),
        Accept: "application/json",
        "X-Atlassian-Token": "no-check",
      },
      body: form,
    });

    if (!response.ok) {
      throw new Error(`Jira attachment upload failed: ${response.status} ${await response.text()}`);
    }
  }

  private authHeader(): string {
    return `Basic ${Buffer.from(`${this.config.email}:${this.config.apiToken}`).toString("base64")}`;
  }
}

function toAdfDescription(email: EmailForAnalysis, analysis: PhishingAnalysis): object {
  return {
    type: "doc",
    version: 1,
    content: [
      paragraph(`A phishing email was reported by ${email.recipient} with subject "${email.subject}".`),
      heading("OpenAI analysis"),
      paragraph(analysis.summary),
    ],
  };
}

function paragraph(text: string): object {
  return {
    type: "paragraph",
    content: [{ type: "text", text }],
  };
}

function heading(text: string): object {
  return {
    type: "heading",
    attrs: { level: 2 },
    content: [{ type: "text", text }],
  };
}
