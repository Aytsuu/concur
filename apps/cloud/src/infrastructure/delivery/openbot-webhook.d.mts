export function validateOpenBotConfiguration(value: string, secret: string): URL;
export function openBotHeaders(secret: string, deliveryId: string, timestamp: string, body: string): Record<string, string>;
export function sendOpenBotWebhook(connection: {url: string; secret: string}, deliveryId: string, body: string): Promise<{status: number}>;
