import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getPostBySlug, getPostDescription, getRelatedPosts, getSeoTitle } from '@/lib/blog/posts';
import { isPostLive } from '@/lib/blog/status';
import { renderArticle, getReadingTime } from '@/lib/blog/markdown';
import { formatPostDate } from '@/lib/blog/format';
import { ArrowUpRight } from 'lucide-react';
import BlogNav from '@/components/blog/BlogNav';
import TableOfContents from '@/components/blog/TableOfContents';
import CommentsSection from '@/components/blog/CommentsSection';
import CodeBlockCopyButtons from '@/components/blog/CodeBlockCopyButtons';
import ArticleReadTracker from '@/components/analytics/ArticleReadTracker';
import LegalLinks from '@/components/legal/LegalLinks';
import { ogImage } from '@/lib/og';
import { jsonLd } from '@/lib/structured-data';

const CONTAINER = 'mx-auto w-full max-w-[1280px] px-6 lg:px-14';

interface Props {
  params: Promise<{ slug: string }>;
}

// Articles live in the runtime volume (content/blog), not in the build: always
// render per request so a deploy can never serve HTML baked from an older
// snapshot or template. The per-request CSP nonce requires it anyway.
export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostBySlug(slug);

  if (!post || !isPostLive(post)) {
    return { title: 'Article non trouvé' };
  }

  const title = getSeoTitle(post);
  const description = getPostDescription(post);
  const url = `https://albanmary.com/blog/${post.slug}/`;

  // twitter:* is filled from openGraph (see the root layout)
  return {
    title,
    description,
    authors: [{ name: post.author, url: 'https://albanmary.com/' }],
    openGraph: {
      title,
      description,
      url,
      type: 'article',
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      authors: [post.author],
      tags: post.tags,
      section: post.category,
      siteName: 'Alban Mary',
      locale: post.locale === 'en' ? 'en_US' : 'fr_FR',
      images: [ogImage(`/blog/${post.slug}/og.png`, post.title)],
    },
    alternates: {
      canonical: post.canonicalUrl || url,
    },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = getPostBySlug(slug);

  if (!post || !isPostLive(post)) {
    notFound();
  }

  const description = getPostDescription(post);
  const { html: contentHtml, toc } = await renderArticle(post.content, { title: post.title });
  const relatedPosts = getRelatedPosts(post, 2);
  const url = `https://albanmary.com/blog/${post.slug}/`;
  const isProxmox = post.tags.includes('proxmox');

  const postingJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    '@id': `${url}#article`,
    url,
    headline: post.title,
    description,
    author: {
      '@type': 'Person',
      '@id': 'https://albanmary.com/#person',
      name: post.author,
      url: 'https://albanmary.com/',
    },
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': url,
    },
    image: {
      '@type': 'ImageObject',
      url: `${url}og.png`,
      width: 1200,
      height: 630,
    },
    thumbnailUrl: `${url}og.png`,
    publisher: {
      '@type': 'Person',
      '@id': 'https://albanmary.com/#person',
      name: 'Alban Mary',
      url: 'https://albanmary.com/',
    },
    keywords: post.tags.join(', '),
    wordCount: post.content.split(/\s+/).length,
    articleSection: post.category || 'General',
    inLanguage: post.locale,
    isPartOf: {
      '@type': 'WebSite',
      '@id': 'https://albanmary.com/#website',
    },
    isAccessibleForFree: true,
    copyrightHolder: {
      '@type': 'Person',
      name: 'Alban Mary',
    },
  };

  // BreadcrumbList for SEO
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Accueil',
        item: 'https://albanmary.com/',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Blog',
        item: 'https://albanmary.com/blog/',
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: post.title,
        item: url,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(postingJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbJsonLd) }}
      />
      <main className="bg-[#f3f1ec] text-[#141414] font-sans min-h-screen">
        {/* Dark hero */}
        <div className="bg-[#0e100f] text-[#e4e7e4] pb-16 lg:pb-[72px]">
          <BlogNav />
          <div className={CONTAINER}>
            <div className="grid lg:grid-cols-12 gap-5 pt-8 lg:pt-12">
              <div className="lg:col-span-3 font-mono text-[13px]">
                <Link href="/blog/" className="text-[#9aa19c] hover:text-white hover:no-underline">← Articles</Link>
              </div>
              <div className="lg:col-span-9 flex flex-col gap-6">
                {post.category && (
                  <span className="font-mono text-[12px] border border-[#2c322e] text-[var(--ok)] px-2 py-1 self-start">
                    {post.category}
                  </span>
                )}
                <h1 className="m-0 font-extrabold tracking-[-0.045em]" style={{ fontSize: 'clamp(38px, 7vw, 80px)', lineHeight: 0.95 }}>
                  {post.title}
                </h1>
                <p className="m-0 text-[20px] leading-[1.55] text-[#9aa19c] max-w-[720px]">{description}</p>
                <div className="flex flex-wrap gap-6 font-mono text-[13px] text-[#9aa19c] pt-3.5 border-t border-[#232825]">
                  <span className="text-[#e4e7e4]">{post.author}</span>
                  <time dateTime={post.publishedAt || post.updatedAt}>{formatPostDate(post.publishedAt || post.updatedAt)}</time>
                  <span>{getReadingTime(post.content, post.locale)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Body: TOC + article */}
        <div className={CONTAINER}>
          <div className="grid lg:grid-cols-12 gap-5 pt-12 lg:pt-[72px] items-start">
            {toc.length >= 2 && <TableOfContents items={toc} />}
            <div className="lg:col-span-7 lg:col-start-4 min-w-0">
              <CodeBlockCopyButtons />
              <div className="blog-content" dangerouslySetInnerHTML={{ __html: contentHtml }} />
              <ArticleReadTracker slug={post.slug} />

              {post.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-8 mt-6 border-t-2 border-[#141414]">
                  {post.tags.map((tag) => (
                    <Link
                      key={tag}
                      href={`/blog/?tag=${encodeURIComponent(tag)}#articles`}
                      className="font-mono text-[13px] bg-[#e6e3dc] px-2.5 py-1.5 hover:bg-[#141414] hover:text-[#f3f1ec] hover:no-underline transition-colors"
                    >
                      #{tag}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Author card (dark, whoami style) */}
        <div className={CONTAINER}>
          <div className="grid lg:grid-cols-12 gap-5 pt-20">
            <div className="lg:col-span-7 lg:col-start-4 bg-[#0e100f] text-[#e4e7e4] font-mono text-[13px]">
              <div className="px-4 py-2.5 border-b border-[#232825] text-[#7d8580]">$ whoami</div>
              <div className="p-5 flex flex-col gap-3.5">
                <span className="font-sans text-[22px] font-bold">Alban Mary</span>
                <span className="font-sans text-[16px] leading-[1.55] text-[#9aa19c]">
                  Ingénieur systèmes &amp; réseaux en alternance chez Epsight, étudiant à l&apos;EPSI Nantes. J&apos;écris ici ce que je mets en place.
                </span>
                <div className="flex flex-wrap gap-5">
                  <Link href="/" className="text-[var(--ok)] hover:no-underline">Portfolio →</Link>
                  {isProxmox && (
                    <Link href="/proxmox/" className="text-[var(--ok)] hover:no-underline">Expertise Proxmox →</Link>
                  )}
                  <a href="https://github.com/Kidoly" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1">GitHub <ArrowUpRight className="w-3.5 h-3.5" aria-hidden /></a>
                  <a href="https://www.linkedin.com/in/alban-mary/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1">LinkedIn <ArrowUpRight className="w-3.5 h-3.5" aria-hidden /></a>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Comments */}
        <div className={CONTAINER}>
          <div className="grid lg:grid-cols-12 gap-5 pt-24">
            <div className="font-plex text-[13px] lg:col-span-3">(Commentaires)</div>
            <div className="lg:col-span-7">
              <CommentsSection slug={post.slug} />
            </div>
          </div>
        </div>

        {/* Related posts */}
        {relatedPosts.length > 0 && (
          <div className={CONTAINER}>
            <div className="grid lg:grid-cols-12 gap-5 pt-24 pb-20">
              <div className="font-plex text-[13px] lg:col-span-3">(À lire aussi)</div>
              <div className="lg:col-span-9 flex flex-col border-b-2 border-[#141414]">
                {relatedPosts.map((rp) => (
                  <Link
                    key={rp.id}
                    href={`/blog/${rp.slug}/`}
                    className="grid grid-cols-[1fr_auto] lg:grid-cols-[130px_minmax(0,1fr)_150px_24px] gap-x-5 gap-y-2 items-baseline py-5 border-t-2 border-[#141414] hover:text-[var(--accent)] hover:no-underline transition-colors"
                  >
                    <time dateTime={rp.publishedAt || rp.updatedAt} className="font-plex text-[12px] text-[#68655f] order-1">{formatPostDate(rp.publishedAt || rp.updatedAt)}</time>
                    <span className="text-[22px] font-bold tracking-[-0.015em] leading-[1.2] col-span-2 lg:col-span-1 order-3 lg:order-2">{rp.title}</span>
                    <span className="font-mono text-[12px] bg-[#e6e3dc] text-[#141414] px-2 py-1 justify-self-start order-2 lg:order-3">{rp.category}</span>
                    <span className="text-[var(--accent)] justify-self-end hidden lg:flex items-center order-4"><ArrowUpRight className="w-4 h-4" strokeWidth={2.5} aria-hidden /></span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className={CONTAINER}>
          <footer className="py-6 border-t border-[#c9c5bd] text-[13px] flex flex-wrap justify-between gap-x-5 gap-y-2">
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              <span>© 2026 Alban Mary</span>
              <LegalLinks />
            </div>
            <div className="flex gap-5">
              <a href="https://github.com/Kidoly" target="_blank" rel="noopener noreferrer">GitHub</a>
              <a href="https://www.linkedin.com/in/alban-mary/" target="_blank" rel="noopener noreferrer">LinkedIn</a>
              <a href="/blog/feed.xml">RSS</a>
            </div>
          </footer>
        </div>
      </main>
    </>
  );
}
