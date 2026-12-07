export const OPENBOT_CLIENT_ID: string;
export function digestToken(token: string): string;
export function canExchangeCode(grant: { revokedAt?: Date } | null, createdAt: unknown): boolean;
export function validateTokenClaims(claims: Record<string, unknown> | null, ownerId: string): boolean;
export function forceConsent(prompt: string | null): string | null;
