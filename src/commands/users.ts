import { setUser, readConfig } from "../config.js";
import { createUser, getUser, deleteUsers, getUsers } from "../lib/db/queries/users.js"
import { createFeed, getFeeds, getNextFeedToFetch, getUserById, markFeedFetched } from "../lib/db/queries/feeds.js";
import { Feed, User, FeedFollow, Post, NewPost } from "../lib/db/schema";
import { fetchFeed } from "../rss.js";
import { createFeedFollow, getFeedByURL, getFeedFollowsForUser, deleteFeedFollow } from "../lib/db/queries/feed-follow.js";
import { parseDuration } from "../lib/time.js";
import { createPost, getPostsForUser } from "../lib/db/queries/posts.js";


export async function loginHandler(cmdName: string, ...args: string[]) {
    if (args.length !== 1) {
        throw new Error("the login handler expects a single argument, the username");
    }
    const [userName] = args;
    const user = await getUser(userName);
    if (!user) {
        throw new Error(`User ${userName} not found`)
    }
    setUser(user.name);
    console.log(`Logged in as ${userName}`);
}

export async function registerHandler(cmdName: string, ...args: string[]) {
    if (args.length !== 1) {
        throw new Error(`usage: ${cmdName} <name>`);
    }
    const [userName] = args;
    const user = await createUser(userName);
    setUser(user.name);

    console.log(`User ${user.name} was created!`);
}

export async function resetHandler(cmdName: string) {
    await deleteUsers();
    console.log("Users deleted successfully!");
}

export async function usersHandler() {
    const users = await getUsers();
    for (const user of users) {
        if (user == readConfig().currentUserName) {
            console.log(`* ${user} (current)`);
            continue;
        }
        console.log(`* ${user}`);
    }
}

export async function scrapeFeeds() {
    const feed = await getNextFeedToFetch();
    if (!feed) {
        console.log("No feeds to fetch");
        return;
    }

    console.log(`Fetching feed: ${feed.name}...`);
    await markFeedFetched(feed.id);

    const feedData = await fetchFeed(feed.url);
    for (const item of feedData.channel.item) {
        const parsedDate = item.pubDate ? new Date(item.pubDate) : null;
        const publishedAt = parsedDate && !isNaN(parsedDate.getTime()) ? parsedDate : null;

        await createPost({
            url: item.link,
            feedId: feed.id,
            title: item.title,
            description: item.description,
            publishedAt,
        });
    }

    console.log(
        `Feed ${feed.name} collected, ${feedData.channel.item.length} posts found`
    );
}

function handleError(err: unknown) {
    console.error(`Error scraping feeds: ${err instanceof Error ? err.message : err}`);
}

export async function aggregateHandler(cmdName: string, ...args: string[]) {
    if (args.length !== 1) {
        throw new Error(`Usage: ${cmdName} <time_between_reqs>`);
    }

    const timeArg = args[0];
    const timeBetweenRequests = parseDuration(timeArg);
    if (!timeBetweenRequests) {
        throw new Error(`Invalid duration: ${timeArg}, use the format 1h 30m 15s or 3500ms`);
    }

    console.log(`Collecting feeds every ${timeArg}...`);

    scrapeFeeds().catch(handleError);

    const interval = setInterval(() => {
        scrapeFeeds().catch(handleError);
    }, timeBetweenRequests);

    await new Promise<void>((resolve) => {
        process.on("SIGINT", () => {
            console.log("Shutting down feed aggregator...");
            clearInterval(interval);
            resolve();
        })
    })
}

export async function addFeedHandler(cmdName: string, user: User, ...args: string[]) {
    if (args.length !== 2) {
        throw new Error(`Usage: ${cmdName} <feed_name> <url>`)
    }

    const [name, url] = args;
    const feed = await createFeed(name, url, user.id);
    if (!feed) {
        throw new Error("Failed to create feed");
    }
    await createFeedFollow(feed.id, user.id);
    console.log("Feed created successfully!");
    printFeed(feed, user);
}

function printFeed(feed: Feed, user: User) {
    console.log(`* User:        ${user.name}`);
    console.log(`* name:        ${feed.name}`);
    console.log(`* ID:          ${feed.id}`);
    console.log(`* Created:     ${feed.createdAt}`);
    console.log(`* Updated:     ${feed.updatedAt}`);
    console.log(`* URL:         ${feed.url}`);
}


export async function listFeedsHandler(cmdName: string, ...args: string[]) {
    const feeds = await getFeeds();
    if (feeds.length === 0) {
        console.log("No feeds found");
        return;
    }

    console.log(`Found ${feeds.length}`);
    for (const feed of feeds) {
        const user = await getUserById(feed.userId);
        if (!user) {
            throw new Error(`Failed to find user for ${feed.id}`);
        }

        console.log(`* Name:    ${feed.name}`);
        console.log(`* URL:     ${feed.url}`);
        console.log(`* User:    ${user.name}`);
        console.log("=======<:>========<:|:>========<:>========")
    }
}

export async function followHandler(cmdName: string, user: User, ...args: string[]) {
    // print feed name & curr user
    if (args.length !== 1) {
        throw new Error("Usage: <cmdname> <url>")
    }

    const [feedURL] = args;
    const feed = await getFeedByURL(feedURL);
    if (!feed) {
        throw new Error(`Feed not found: ${feedURL}`);
    }

    const ffRow = await createFeedFollow(feed.id, user.id);
    console.log(`Feed:      ${ffRow.feedName}`);
    console.log(`Username:  ${ffRow.userName}`);
}

export async function followingHandler(cmdName: string, user: User, ...args: string[]) {
    const feedFollows = await getFeedFollowsForUser(user.id);
    if (feedFollows.length === 0) {
        console.log(`No feed found for this user: ${user.name}`);
        return;
    }

    console.log(`Feed follows for ${user.id}`);
    for (const ff of feedFollows) {
        console.log(`* ${ff.feedName}`);
    }
}

export async function unfollowHandler(cmdName: string, user: User, ...args: string[]) {
    if (args.length !== 1) {
        throw new Error("Usage: <cmdname> <feed_url>")
    }

    const [feedURL] = args;
    const feed = await getFeedByURL(feedURL);
    if (!feed) {
        throw new Error(`Feed not found: ${feedURL}`);
    }

    const result = await deleteFeedFollow(feed.id, user.id);
    if (!result) {
        throw new Error(`Failed to unfollow feed: ${feed.name} and user: ${user.name}`);
    }

    console.log(`Unfollowed feed: ${feed.name} for user: ${user.name}`);
}

export async function browseHandler(cmdName: string, user: User, ...args: string[]) {
    if (args.length > 1) {
        throw new Error(`Usage: ${cmdName} [limit]`);
    }

    let limit = 2;
    if (args.length === 1) {
        const specifiedLimit = Number(args[0]);
        if (!/^\d+$/.test(args[0]) || !Number.isSafeInteger(specifiedLimit) || specifiedLimit <= 0) {
            throw new Error(`Invalid limit: ${args[0]}`);
        }
        limit = specifiedLimit;
    }

    const posts = await getPostsForUser(user.id, limit);

    console.log(`Found ${posts.length} posts for user ${user.name}`);
    for (const post of posts) {
        console.log(`${post.publishedAt ?? "Unknown date"} from ${post.feedName}`);
        console.log(`--- ${post.title} ---`);
        console.log(`    ${post.description}`);
        console.log(`Link: ${post.url}`);
        console.log(`=====================================`);
    }
}