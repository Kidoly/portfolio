import { getPostBySlug } from '@/lib/blog/posts';
import { isPostLive } from '@/lib/blog/status';
import { ogResponse, OgTitleCard } from '@/lib/og';

/** Share card of an article. */
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const found = getPostBySlug(slug);
  // A draft or scheduled post does not give its title away
  const post = found && isPostLive(found) ? found : null;
  const title = post ? post.title : 'Notes d’infra';
  const category = post ? post.category || 'Blog' : 'Blog';

  return ogResponse(<OgTitleCard category={category} title={title} />);
}
