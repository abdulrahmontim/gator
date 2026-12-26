import { db } from "..";
import { feeds, users } from "../schema";
import { eq, sql } from "drizzle-orm";


export async function createFeed(name: string, url: string, userId: string) {
    const [result] = await db.insert(feeds).values({
        name: name,
        url: url,
        userId: userId
    }).returning();
    return result;
}

export async function getFeeds() {
    const result = await db.select().from(feeds);
    return result;
}

export async function getUserById(feedId: string) {
    const [result] = await db.select().from(users).where(eq(users.id, feedId));
    return result;
}

export async function markFeedFetched(feedId: string) {
    const [result] = await db
    .update(feeds)
    .set({
        lastFetchedAt: new Date(),
        updatedAt: new Date()
    })
    .where(eq(feeds.id, feedId))
    .returning();

    return result;
}

export async function getNextFeedToFetch() {
    const [result] = await db
    .select()
    .from(feeds)
    .orderBy(sql`${feeds.lastFetchedAt} ASC NULLS FIRST`)
    .limit(1);

    return result;
}
