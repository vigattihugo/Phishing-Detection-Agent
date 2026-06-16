import type {
  Attachment,
  EmailForAnalysis,
  EmailProvider,
  PhishingAnalyzer,
  ProcessedMessageStore,
  RawEmailMessage,
} from "./types.js";
import { normalizeEmail } from "./email/normalize.js";
import { JiraClient } from "./jira/jira-client.js";
import { HtmlScreenshotClient } from "./attachments/html-screenshot-client.js";

export interface PhishingDetectionAgentOptions {
  emailProvider: EmailProvider;
  analyzer: PhishingAnalyzer;
  jira: JiraClient;
  processedStore: ProcessedMessageStore;
  screenshotClient?: HtmlScreenshotClient;
  dryRun: boolean;
}

export class PhishingDetectionAgent {
  constructor(private readonly options: PhishingDetectionAgentOptions) {}

  async runOnce(): Promise<void> {
    const messages = await this.options.emailProvider.poll();

    for (const raw of messages) {
      await this.process(raw);
    }
  }

  async process(raw: RawEmailMessage): Promise<void> {
    if (await this.options.processedStore.has(raw.id)) {
      console.info(`Skipping already processed email ${raw.id}`);
      return;
    }

    const email = normalizeEmail(raw);
    const analysis = await this.options.analyzer.analyze(email);
    const attachments = await this.buildAttachments(email);

    if (this.options.dryRun) {
      console.info(
        JSON.stringify(
          {
            dryRun: true,
            emailId: email.id,
            subject: email.subject,
            malicious: analysis.malicious,
            attachmentNames: attachments.map((attachment) => attachment.filename),
          },
          null,
          2,
        ),
      );
      await this.options.processedStore.mark(email.id);
      return;
    }

    const issue = await this.options.jira.createIssue(email, analysis);
    await Promise.all(attachments.map((attachment) => this.options.jira.addAttachment(issue.key, attachment)));
    await this.options.processedStore.mark(email.id);
    console.info(`Created Jira issue ${issue.key} for email ${email.id}`);
  }

  private async buildAttachments(email: EmailForAnalysis): Promise<Attachment[]> {
    const attachments: Attachment[] = [
      {
        filename: "emailBody.txt",
        contentType: "text/plain; charset=utf-8",
        data: Buffer.from(email.textBody, "utf8"),
      },
    ];

    if (this.options.screenshotClient) {
      attachments.unshift(await this.options.screenshotClient.render(email.htmlBody));
    }

    return attachments;
  }
}
