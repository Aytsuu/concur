import type { Db, ClientSession } from "mongodb";
export function openBotAuthorized(db: Db, ownerId: string, session?: ClientSession): Promise<boolean>;
