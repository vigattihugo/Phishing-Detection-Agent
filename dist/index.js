import { OpenAiPhishingAnalyzer } from "./analysis/openai-analyzer.js";
import { PhishingDetectionAgent } from "./agent.js";
import { HtmlScreenshotClient } from "./attachments/html-screenshot-client.js";
import { loadConfig } from "./config.js";
import { GmailProvider } from "./email/gmail-provider.js";
import { OutlookProvider } from "./email/outlook-provider.js";
import { JiraClient } from "./jira/jira-client.js";
import { FileProcessedMessageStore } from "./storage/file-processed-message-store.js";
const config = loadConfig();
const emailProvider = config.emailProvider === "gmail"
    ? new GmailProvider(config.gmail.accessToken)
    : new OutlookProvider(config.outlook.accessToken);
const agent = new PhishingDetectionAgent({
    emailProvider,
    analyzer: new OpenAiPhishingAnalyzer(config.openai.apiKey, config.openai.model),
    jira: new JiraClient(config.jira),
    processedStore: new FileProcessedMessageStore(config.processedStorePath),
    screenshotClient: config.hcti ? new HtmlScreenshotClient(config.hcti.userId, config.hcti.apiKey) : undefined,
    dryRun: config.dryRun,
});
await agent.runOnce();
if (process.argv.includes("--watch")) {
    setInterval(() => {
        agent.runOnce().catch((error) => {
            console.error(error instanceof Error ? error.message : error);
        });
    }, config.pollIntervalSeconds * 1000);
}
