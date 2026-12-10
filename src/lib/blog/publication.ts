import { commitFile } from './github';
import { getPostStatus } from './status';
import type { BlogPost } from './types';

/** Publication date sent by the admin, as ISO: undefined when absent, null when unreadable. */
export function parsePublishedAt(value: unknown): string | undefined | null {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value !== 'string') return null;
  const time = Date.parse(value);
  return Number.isNaN(time) ? null : new Date(time).toISOString();
}

/**
 * Sets the publication asked by the admin: draft, published now (a post that
 * was not live yet takes the current date) or published at `publishedAt`, a
 * future date scheduling it.
 */
export function applyPublication(post: BlogPost, published: boolean, publishedAt: string | undefined, wasLive: boolean) {
  post.published = published;
  if (!published) return;
  if (publishedAt) post.publishedAt = publishedAt;
  else if (!wasLive) post.publishedAt = new Date().toISOString();
}

/** Flags a scheduled post for its go-live tasks; to call after every change, right before saving. */
export function markScheduled(post: BlogPost) {
  if (getPostStatus(post) === 'scheduled') post.scheduled = true;
  else delete post.scheduled;
}

/** Commits a live post to the repo. The repo is public: never call it before the post is live. */
export function commitPost(post: BlogPost, message: string, author: { name: string; email: string }) {
  return commitFile({
    path: `content/blog/${post.id}.json`,
    content: JSON.stringify(post, null, 2),
    message,
    author,
  });
}
