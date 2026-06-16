import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
export class FileProcessedMessageStore {
    filePath;
    constructor(filePath) {
        this.filePath = filePath;
    }
    async has(messageId) {
        const ids = await this.read();
        return ids.has(messageId);
    }
    async mark(messageId) {
        const ids = await this.read();
        ids.add(messageId);
        await mkdir(dirname(this.filePath), { recursive: true });
        await writeFile(this.filePath, JSON.stringify([...ids].sort(), null, 2), "utf8");
    }
    async read() {
        try {
            const content = await readFile(this.filePath, "utf8");
            const parsed = JSON.parse(content);
            return new Set(Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string") : []);
        }
        catch (error) {
            if (isMissingFile(error))
                return new Set();
            throw error;
        }
    }
}
function isMissingFile(error) {
    return typeof error === "object" && error !== null && "code" in error && error.code === "ENOENT";
}
