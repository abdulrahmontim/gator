# Gator

Gator is a multi-user RSS feed aggregator for the command line, built with TypeScript, PostgreSQL and [Drizzle ORM](https://orm.drizzle.team/).

Register users, add and follow RSS feeds, collect posts on a schedule, and browse the latest ones from your terminal.

## Features

- Multiple local users, with feeds shared between them
- Follow and unfollow any feed that has been added
- A long-running aggregator that fetches the least recently updated feed at each interval
- Posts stored in PostgreSQL and de-duplicated by URL
- Typed schema and queries, with versioned SQL migrations

## Prerequisites

- [Node.js](https://nodejs.org/) 22 (the exact version is in [`.nvmrc`](.nvmrc))
- [PostgreSQL](https://www.postgresql.org/), running locally or remotely

## Setup

### 1. Install dependencies

From the root of the cloned repository:

```bash
npm install
```

### 2. Create a database

```bash
createdb gator
```

### 3. Create the config file

Gator reads its settings from `~/.gatorconfig.json` in your home directory:

```json
{
  "db_url": "postgres://username:password@localhost:5432/gator",
  "current_user_name": "placeholder"
}
```

| Key                 | Description                                                        |
| ------------------- | ------------------------------------------------------------------ |
| `db_url`            | PostgreSQL connection string                                       |
| `current_user_name` | The active user, updated automatically by `register` and `login`   |

`current_user_name` must not be empty, even before you register your first user. Any placeholder value works, and `register` replaces it.

This file contains your database credentials, so keep it out of version control.

### 4. Run the migrations

```bash
npm run migrate
```

## Usage

```bash
npm start -- <command> [arguments]
```

### Quick start

```bash
npm start -- register alice
npm start -- addfeed "Hacker News" https://news.ycombinator.com/rss
npm start -- agg 1m
```

`agg` runs until you press `Ctrl+C`. Once it has collected some posts, read them with:

```bash
npm start -- browse 5
```

### Commands

Commands marked "Yes" act as the current user, who must exist in the database.

| Command                | Needs user | Description                                                        |
| ---------------------- | ---------- | ------------------------------------------------------------------ |
| `register <name>`      | No         | Create a user and log in as them                                   |
| `login <name>`         | No         | Switch to an existing user                                         |
| `users`                | No         | List all users and mark the current one                            |
| `reset`                | No         | **Delete all users**, along with their feeds, follows and posts    |
| `feeds`                | No         | List all feeds and who added them                                  |
| `agg <interval>`       | No         | Fetch one feed immediately, then another at every interval         |
| `addfeed <name> <url>` | Yes        | Add a feed and follow it                                           |
| `follow <url>`         | Yes        | Follow a feed that has already been added                          |
| `following`            | Yes        | List the feeds you follow                                          |
| `unfollow <url>`       | Yes        | Stop following a feed                                              |
| `browse [limit]`       | Yes        | Show the newest posts from feeds you follow (default: 2)           |

`<interval>` is a whole number followed by one unit: `ms`, `s`, `m` or `h`, such as `30s`, `5m` or `1h`. Combined values like `1h30m` are not supported. Please choose an interval that is considerate to the servers you fetch from.

## Project structure

```text
src/
├── index.ts          # Entry point and command registration
├── command.ts        # Command registry and dispatcher
├── middleware.ts     # Resolves the current user for commands that need one
├── config.ts         # Reads and writes ~/.gatorconfig.json
├── rss.ts            # Fetches and parses RSS feeds
├── commands/
│   └── users.ts      # Command handlers
└── lib/
    ├── time.ts       # Interval parsing
    └── db/
        ├── index.ts  # Database connection
        ├── schema.ts # Drizzle table definitions
        ├── queries/  # Query helpers
        ├── meta/     # Drizzle migration metadata
        └── *.sql     # Generated migrations
```

## Development

| Script             | Description                                      |
| ------------------ | ------------------------------------------------ |
| `npm start`        | Run the CLI with `tsx`                           |
| `npm run generate` | Generate a migration after changing `schema.ts`  |
| `npm run migrate`  | Apply pending migrations                         |
| `npx tsc --noEmit` | Type-check the project                           |

## License

ISC
