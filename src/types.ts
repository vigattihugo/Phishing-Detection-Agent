export type EmailProviderName = "gmail" | "outlook";

export interface RawEmailMessage {
  provider: EmailProviderName;
  id: string;
  subject?: string;
  recipient?: string;
  htmlBody?: string;
  textBody?: string;
  headers?: HeaderMap;
}

export type HeaderMap = Record<string, string[]>;

export interface EmailForAnalysis {
  provider: EmailProviderName;
  id: string;
  subject: string;
  recipient: string;
  htmlBody: string;
  textBody: string;
  headers: HeaderMap;
}

export interface PhishingAnalysis {
  malicious: boolean;
  summary: string;
}

export interface JiraIssue {
  key: string;
  id: string;
  self?: string;
}

export interface Attachment {
  filename: string;
  contentType: string;
  data: Buffer;
}

export interface EmailProvider {
  poll(): Promise<RawEmailMessage[]>;
}

export interface PhishingAnalyzer {
  analyze(email: EmailForAnalysis): Promise<PhishingAnalysis>;
}

export interface ProcessedMessageStore {
  has(messageId: string): Promise<boolean>;
  mark(messageId: string): Promise<void>;
}
