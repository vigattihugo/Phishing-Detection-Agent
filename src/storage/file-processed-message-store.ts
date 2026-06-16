import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import type { ProcessedMessageStore } from "../types.js";

export class FileProcessedMessageStore implements ProcessedMessageStore {
  constructor(private readonly filePath: string) {}

  async has(messageId: string): Promise<boolean> {
    const ids = await this.read();
    return ids.has(messageId);
  }

  async mark(messageId: string): Promise<void> {
    const ids = await this.read();
    ids.add(messageId);
    await mkdir(dirname(this.filePath), { recursive: true });
    await writeFile(this.filePath, JSON.stringify([...ids].sort(), null, 2), "utf8");
  }

  private async read(): Promise<Set<string>> {
    try {
      const content = await readFile(this.filePath, "utf8");
      const parsed = JSON.parse(content) as unknown;
      return new Set(Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : []);
    } catch (error) {
      if (isMissingFile(error)) return new Set();
      throw error;
    }
  }
}

function isMissingFile(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "ENOENT";
}
