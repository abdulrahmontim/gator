import { CommandRegistry, registerCommand, runCommand } from "./command.js";
import { argv, exit } from "node:process";
import { loginHandler, registerHandler, resetHandler,
        usersHandler, aggregateHandler, addFeedHandler,
        listFeedsHandler, followHandler, followingHandler
        , unfollowHandler, browseHandler }
from "./commands/users.js";
import { middlewareLoggedIn } from "./middleware.js";


async function main() {
  const commandsRegistry: CommandRegistry = {};
  registerCommand(commandsRegistry, "login", loginHandler);
  registerCommand(commandsRegistry, "register", registerHandler);
  registerCommand(commandsRegistry, "reset", resetHandler);
  registerCommand(commandsRegistry, "users", usersHandler);
  registerCommand(commandsRegistry, "agg", aggregateHandler);
  registerCommand(commandsRegistry, "addfeed", middlewareLoggedIn(addFeedHandler));
  registerCommand(commandsRegistry, "feeds", listFeedsHandler);
  registerCommand(commandsRegistry, "follow", middlewareLoggedIn(followHandler));
  registerCommand(commandsRegistry, "following", middlewareLoggedIn(followingHandler));
  registerCommand(commandsRegistry, "unfollow", middlewareLoggedIn(unfollowHandler));
  registerCommand(commandsRegistry, "browse", middlewareLoggedIn(browseHandler));

  const args = argv.slice(2);

  if (args.length === 0) {
    console.error("Not enough arguments were provided");
    exit(1);
  }

  const [cmdName, ...remArgs] = args;
  try {
    await runCommand(commandsRegistry, cmdName, ...remArgs);
  } catch (err) {
    if (err instanceof Error) {
      console.error("Message:", err.message);
      console.error("Cause:", err.cause);
    }
    exit(1);
  }
  process.exit(0);
}

main();
