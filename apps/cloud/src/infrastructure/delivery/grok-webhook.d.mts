export function validateGrokConfiguration(url: string, key: string): URL;
export function sendGrokWebhook(connection: { url: string; key: string }, body: string): Promise<{ status: number }>;
