export class OpenAiPhishingAnalyzer {
    apiKey;
    model;
    constructor(apiKey, model) {
        this.apiKey = apiKey;
        this.model = model;
    }
    async analyze(email) {
        const response = await fetch("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${this.apiKey}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                model: this.model,
                response_format: { type: "json_object" },
                messages: [
                    {
                        role: "system",
                        content: "You are a security analyst. Return only JSON with keys malicious:boolean and summary:string. " +
                            "The summary must be detailed, suitable for Jira wiki text, and explain suspicious or benign signals.",
                    },
                    {
                        role: "user",
                        content: JSON.stringify({
                            task: "Analyze whether this reported email is phishing or benign.",
                            subject: email.subject,
                            recipient: email.recipient,
                            headers: email.headers,
                            htmlBody: email.htmlBody,
                            textBody: email.textBody,
                        }),
                    },
                ],
            }),
        });
        if (!response.ok) {
            throw new Error(`OpenAI API failed: ${response.status} ${await response.text()}`);
        }
        const payload = (await response.json());
        return parseAnalysis(payload.choices?.[0]?.message?.content);
    }
}
export function parseAnalysis(content) {
    if (!content) {
        throw new Error("OpenAI returned an empty analysis.");
    }
    const parsed = JSON.parse(content);
    if (typeof parsed.malicious !== "boolean" || typeof parsed.summary !== "string") {
        throw new Error("OpenAI analysis does not match the expected schema.");
    }
    return {
        malicious: parsed.malicious,
        summary: parsed.summary.trim(),
    };
}
