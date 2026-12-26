import { XMLParser } from "fast-xml-parser";


type RSSFeed = {
    channel: {
        title: string;
        link: string;
        description: string;
        item: RSSItem[];
    };
};

type RSSItem = {
    title: string;
    link: string;
    description: string;
    pubDate: string;
}

export async function fetchFeed(feedURL: string): Promise<RSSFeed> {
    const response = await fetch(feedURL, {
        headers: {
            "User-Agent": "gator",
        },
    });
    if (!response.ok) {
        throw new Error(`Failed to fetch feed, ${response.status}:${response.statusText}`);
    }
    const xmlText = await response.text();
    const parser = new XMLParser({
        processEntities: false
    });

    const result = parser.parse(xmlText);

    const channel = result.rss?.channel;
    if (!channel) {
        throw new Error("Failed to parse channel");
    }

    if (!channel.title || !channel.link || !channel.description) {
        throw new Error("Failed to parse channel metadata");
    }

    const { title, link, description } = channel;

    const items = Array.isArray(channel.item) ? channel.item : [];
    const rssItems: RSSItem[] = [];
    
    for (const item of items) {
        if (!item || !item.title || !item.link || !item.description || !item.pubDate) {
            continue;
        }

        rssItems.push({
            title: item.title,
            link: item.link,
            description: item.description,
            pubDate: item.pubDate
        })
    }
    const rssFeed: RSSFeed = {
        channel: {
            title: title,
            link: link,
            description: description,
            item: rssItems
        }
    }

    return rssFeed;
}
