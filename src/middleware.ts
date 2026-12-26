import { User } from "../src/lib/db/schema.js";
import { CommandHandler } from "./command.js";
import { readConfig } from "./config.js";
import { getUser } from "./lib/db/queries/users.js";


export type UserCommandHandler = (
    cmdName: string,
    user: User,
    ...args: string[]
) => Promise<void>;


export function middlewareLoggedIn(handler: UserCommandHandler): CommandHandler {
    return async (cmdName: string, ...args: string[]) => {
        const config = readConfig();
        if (!config.currentUserName) {
            throw new Error("You must be logged in to run this command");
        }

        const user = await getUser(config.currentUserName);
        if (!user) {
            throw new Error(`User ${config.currentUserName} not found`);
        }
        await handler(cmdName, user, ...args);
    };
}