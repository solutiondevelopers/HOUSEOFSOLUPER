import React, { useEffect, useState } from 'react';
import { ArrowLeft, Calendar, Clock, ExternalLink, Loader2, User } from 'lucide-react';
import { fetchPublicPostBySlug } from '../../api/cms';
import { useSiteContent } from '../../context/siteContentState';
import { isRenderableImageUrl, isValidExternalUrl } from '../../shared/utils/navigation';
import { WorkspaceHeader } from './WorkspaceHeader';

export function BlogDetailPage({
  slug,
  theme,
  toggleTheme,
  onNavigate,
  onBack,
}) {
  const cms = useSiteContent();
  const cachedPost =
    (cms?.publicPosts || []).find(
      (item) => item.slug === slug || String(item.id) === slug,
    ) || null;

  const [fetchedState, setFetchedState] = useState({
    slug: null,
    post: null,
    error: '',
  });

  useEffect(() => {
    if (!slug || cachedPost) {
      return undefined;
    }

    let active = true;

    fetchPublicPostBySlug(slug)
      .then((data) => {
        if (!active) return;
        setFetchedState({
          slug,
          post: data?.post || null,
          error: data?.post ? '' : 'Published blog post not found.',
        });
      })
      .catch((err) => {
        if (!active) return;
        setFetchedState({
          slug,
          post: null,
          error: err?.message || 'Published blog post not found.',
        });
      });

    return () => {
      active = false;
    };
  }, [slug, cachedPost]);

  const activeFetched = fetchedState.slug === slug ? fetchedState : null;
  const post = cachedPost || activeFetched?.post || null;
  const isLoading = !post && activeFetched === null;
  const error = !post ? activeFetched?.error || '' : '';

  const isLight = theme === 'light';
  const isBot = theme === 'bot';

  const pageSurface = isBot
    ? 'bg-black text-green-400'
    : isLight
      ? 'bg-white text-black'
      : 'bg-[#09090b] text-white';

  const wordCount = (post?.content || '').trim().split(/\s+/).filter(Boolean).length;
  const readMinutes = Math.max(1, Math.ceil(wordCount / 200));
  const hasValidSourceUrl = post ? isValidExternalUrl(post.sourceUrl) : false;

  return (
    <div className={`flex-1 flex flex-col min-w-0 ${pageSurface}`}>
      <WorkspaceHeader
        theme={theme}
        toggleTheme={toggleTheme}
        currentPath={`/blogs/${slug}`}
        onNavigate={onNavigate}
      />

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              if (onBack) {
                onBack();
              } else {
                onNavigate('/');
              }
            }}
            aria-label="Back"
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold uppercase tracking-wider border transition-colors ${
              isBot
                ? 'border-green-700 text-green-400 hover:border-green-400 rounded-none font-mono'
                : isLight
                  ? 'border-neutral-300 text-black hover:border-[#910000] hover:text-[#910000] rounded-xl'
                  : 'border-zinc-700 text-zinc-200 hover:border-[#886237] hover:text-[#886237] rounded-xl'
            }`}
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          {post?.targetSection && (
            <span
              className={`text-[11px] font-bold uppercase tracking-widest px-2.5 py-1 border ${
                isBot
                  ? 'border-green-800 text-green-500 rounded-none font-mono'
                  : isLight
                    ? 'border-neutral-200 text-neutral-600 rounded-full'
                    : 'border-zinc-800 text-zinc-400 rounded-full'
              }`}
            >
              #{post.targetSection}
            </span>
          )}
        </div>

        {isLoading && (
          <div className="py-20 flex items-center justify-center gap-2.5 text-sm font-semibold opacity-80">
            <Loader2 className="w-5 h-5 animate-spin text-amber-500" />
            <span>Loading full blog...</span>
          </div>
        )}

        {!isLoading && (error || !post) && (
          <div
            className={`p-8 border text-center space-y-4 ${
              isBot
                ? 'border-green-900 bg-black text-green-400 rounded-none font-mono'
                : isLight
                  ? 'border-neutral-200 bg-neutral-50 text-black rounded-2xl'
                  : 'border-zinc-800 bg-zinc-950 text-white rounded-2xl'
            }`}
          >
            <h1 className="text-xl font-bold">{error || 'Blog post not found.'}</h1>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className={`px-4 py-2 text-xs font-bold uppercase tracking-wider border ${
                isBot
                  ? 'border-green-500 text-green-400 rounded-none'
                  : isLight
                    ? 'bg-[#910000] text-white border-[#910000] rounded-xl'
                    : 'bg-amber-600 text-white border-amber-600 rounded-xl'
              }`}
            >
              Return to Main Page
            </button>
          </div>
        )}

        {!isLoading && post && (
          <article className="space-y-6">
            {isRenderableImageUrl(post.coverImageUrl) && (
              <img
                src={post.coverImageUrl}
                alt={post.title}
                className="w-full max-h-[420px] object-cover rounded-2xl border border-current/15"
              />
            )}

            <header className="space-y-4 pb-6 border-b border-current/15">
              <div className="flex flex-wrap items-center gap-4 text-xs opacity-75">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <User className="w-3.5 h-3.5" />
                  {post.author?.displayName || post.author?.username || 'Soluper'}
                </span>
                {post.publishedAt && (
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    {new Date(post.publishedAt).toLocaleDateString()}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  {readMinutes} min read
                </span>
              </div>

              <h1 className="text-2xl sm:text-4xl font-bold tracking-tight leading-tight">
                {post.title}
              </h1>

              {Array.isArray(post.tags) && post.tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {post.tags.map((tag) => (
                    <span
                      key={tag}
                      className={`px-2.5 py-1 text-xs font-bold rounded-full border ${
                        isBot
                          ? 'border-green-800 text-green-400 rounded-none font-mono'
                          : isLight
                            ? 'border-amber-300 bg-amber-50 text-amber-800'
                            : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                      }`}
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              {post.summary && (
                <p
                  className={`text-base sm:text-lg leading-relaxed ${
                    isBot ? 'text-green-500 font-mono' : isLight ? 'text-neutral-700' : 'text-zinc-300'
                  }`}
                >
                  {post.summary}
                </p>
              )}
            </header>

            <div
              className={`text-base sm:text-[17px] leading-relaxed whitespace-pre-line break-words ${
                isBot ? 'text-green-300 font-mono' : isLight ? 'text-neutral-900' : 'text-zinc-100'
              }`}
            >
              {post.content}
            </div>

            {(post.sourceName || hasValidSourceUrl) && (
              <div
                className={`mt-8 p-4 border flex flex-wrap items-center gap-2 text-sm ${
                  isBot
                    ? 'border-green-900 bg-black text-green-400 rounded-none font-mono'
                    : isLight
                      ? 'border-neutral-200 bg-neutral-50 text-black rounded-xl'
                      : 'border-zinc-800 bg-zinc-950 text-white rounded-xl'
                }`}
              >
                <span className="font-bold">Source:</span>
                {hasValidSourceUrl ? (
                  <a
                    href={post.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-1.5 font-bold underline underline-offset-2 ${
                      isBot ? 'text-green-400' : 'text-[#910000]'
                    }`}
                  >
                    <span>{post.sourceName || post.sourceUrl}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ) : (
                  <span>{post.sourceName}</span>
                )}
              </div>
            )}
          </article>
        )}
      </main>
    </div>
  );
}
