export function loadConfig(env = process.env) {
    const emailProvider = readProvider(env.EMAIL_PROVIDER);
    const dryRun = readBoolean(env.DRY_RUN, true);
    return {
        dryRun,
        emailProvider,
        pollIntervalSeconds: readPositiveInteger(env.POLL_INTERVAL_SECONDS, 60),
        processedStorePath: env.PROCESSED_STORE_PATH || "data/processed-messages.json",
        openai: {
            apiKey: readRequired(env.OPENAI_API_KEY, "OPENAI_API_KEY"),
            model: env.OPENAI_MODEL || "gpt-4o",
        },
        jira: {
            baseUrl: trimTrailingSlash(readRequiredUnlessDryRun(env.JIRA_BASE_URL, "JIRA_BASE_URL", dryRun)),
            email: readRequiredUnlessDryRun(env.JIRA_EMAIL, "JIRA_EMAIL", dryRun),
            apiToken: readRequiredUnlessDryRun(env.JIRA_API_TOKEN, "JIRA_API_TOKEN", dryRun),
            projectKey: readRequiredUnlessDryRun(env.JIRA_PROJECT_KEY, "JIRA_PROJECT_KEY", dryRun),
            issueType: env.JIRA_ISSUE_TYPE || "Task",
        },
        hcti: optionalPair(env.HCTI_USER_ID, env.HCTI_API_KEY, "userId", "apiKey"),
        gmail: emailProvider === "gmail"
            ? { accessToken: readRequired(env.GMAIL_ACCESS_TOKEN, "GMAIL_ACCESS_TOKEN") }
            : undefined,
        outlook: emailProvider === "outlook"
            ? { accessToken: readRequired(env.OUTLOOK_ACCESS_TOKEN, "OUTLOOK_ACCESS_TOKEN") }
            : undefined,
    };
}
function readProvider(value) {
    if (value === "gmail" || value === "outlook")
        return value;
    return "gmail";
}
function readRequired(value, name) {
    if (!value?.trim())
        throw new Error(`Missing required environment variable: ${name}`);
    return value.trim();
}
function readRequiredUnlessDryRun(value, name, dryRun) {
    if (dryRun && !value?.trim())
        return "dry-run";
    return readRequired(value, name);
}
function readBoolean(value, defaultValue) {
    if (value === undefined)
        return defaultValue;
    return ["1", "true", "yes", "on"].includes(value.toLowerCase());
}
function readPositiveInteger(value, defaultValue) {
    const parsed = Number(value ?? defaultValue);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : defaultValue;
}
function trimTrailingSlash(value) {
    return value.replace(/\/+$/, "");
}
function optionalPair(first, second, firstKey, secondKey) {
    if (!first || !second)
        return undefined;
    return { [firstKey]: first.trim(), [secondKey]: second.trim() };
}
