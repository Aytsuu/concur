import type { ClientSession, Db } from "mongodb";
export function grokAuthorized(db: Db, ownerId: string, generation: string, now?: Date, session?: ClientSession): Promise<boolean>;
