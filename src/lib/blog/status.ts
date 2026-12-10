import type { BlogPost } from './types';

/**
 * A post is live once it is published and its publication date has passed: a
 * published post dated in the future is scheduled, and stays out of the site
 * (pages, lists, sitemap, RSS) until that date. No fs: usable in the admin UI.
 */
export type PostStatus = 'draft' | 'scheduled' | 'published';

export function getPostStatus(post: Pick<BlogPost, 'published' | 'publishedAt'>, now = Date.now()): PostStatus {
  if (!post.published) return 'draft';
  // An empty or unreadable date counts as already published
  return Date.parse(post.publishedAt) > now ? 'scheduled' : 'published';
}

export function isPostLive(post: Pick<BlogPost, 'published' | 'publishedAt'>, now = Date.now()): boolean {
  return getPostStatus(post, now) === 'published';
}
