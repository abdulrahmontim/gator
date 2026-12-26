import { db } from "..";
import { posts, feeds, feedFollows, Post, NewPost } from "../schema";
import { eq, sql } from "drizzle-orm";



export async function createPost(post: NewPost) {
    const [result] = await db
        .insert(posts)
        .values(post)
        .onConflictDoNothing()
        .returning();

        return result;
}

export async function getPostsForUser(userId: string, limit: number) {
    const result = await db.select({
        id: posts.id,
        createdAt: posts.createdAt,
        updatedAt: posts.updatedAt,
        title: posts.title,
        url: posts.url,
        description: posts.description,
        publishedAt: posts.publishedAt,
        feedId: posts.feedId,
        feedName: feeds.name
    })
    .from(posts)
    .innerJoin(feeds, eq(posts.feedId, feeds.id))
    .innerJoin(feedFollows, eq(posts.feedId, feedFollows.feedId))
    .where(eq(feedFollows.userId, userId))
    .orderBy(sql`${posts.publishedAt} DESC NULLS LAST`)
    .limit(limit)


    return result;
}
