import { notifyIndexNow } from '@/lib/indexnow';
import { getAllPosts, savePost } from './posts';
import { commitPost } from './publication';
import { isPostLive } from './status';

/**
 * Scheduled posts: the site shows a post from its publication date on its own
 * (pages render per request), this only runs what a manual publication does
 * right away: commit it to the repo and ping IndexNow. Started once per server
 * process by src/instrumentation.ts; a post that went live while the server was
 * down is handled at the next start.
 */

const INTERVAL_MS = 60_000;
const STARTED = Symbol.for('portfolio.blog-scheduler');

export function publishDuePosts(now = Date.now()): void {
  for (const post of getAllPosts()) {
    if (!post.scheduled || !isPostLive(post, now)) continue;

    delete post.scheduled;
    const saved = savePost(post); // dateModified >= datePublished
    console.log(`[scheduler] published "${saved.title}" (planned for ${saved.publishedAt})`);

    commitPost(saved, `blog: publish "${saved.title}"`, { name: saved.author, email: 'admin@portfolio' });
    notifyIndexNow([`/blog/${saved.slug}/`, '/blog/']);
  }
}

export function startScheduler(): void {
  const state = globalThis as typeof globalThis & { [STARTED]?: boolean };
  if (state[STARTED]) return;
  state[STARTED] = true;

  const tick = () => {
    try {
      publishDuePosts();
    } catch (err) {
      console.error('[scheduler] error:', err);
    }
  };
  tick();
  setInterval(tick, INTERVAL_MS).unref();
}
