import ImageCarousel from "../components/ImageCarousel";
import {
  ArrowLeft,
  Bookmark,
  ChartColumn,
  Flag,
  Heart,
  MessageCircle,
  MoreVertical,
  Pencil,
  Repeat2,
  Share2,
  Trash2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import ConfirmDeleteModal from "../components/ConfirmDeleteModal";
import ImageLightbox from "../components/ImageLightbox";
import { addFavorite, removeFavorite } from "../api/favorite";
import { getLikesByPost, likePost, unlikePost } from "../api/like";
import { repostPost, removeRepost, getRepostStatus } from "../api/repost";
import { getFavorites } from "../api/favorite";
import { deleteFeed, editFeed, getFeedById, incrementView } from "../api/post";
import CommentSection from "../components/CommentSection";
import LinkifiedText from "../components/LinkifiedText";
import ReportModal from "../components/ReportModal";
import { useAuth } from "../hooks/useAuth";
import { getRateLimitMessage } from "../utils/errors";
import { showErrorToast, showSuccessToast } from "../utils/toast";
import { optimizeImage } from "../utils/image";

export default function PostDetail() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [lightbox, setLightbox] = useState(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const { user: currentUser } = useAuth();
  const backPath = location.state?.from || "/home";
  const backLabel =
    backPath === "/notification"
      ? "Back to notifications"
      : backPath.startsWith("/profile/")
        ? "Back to profile"
        : "Back to home";
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const countedViewFor = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState("");
  const [saving, setSaving] = useState(false);
  const [shareStatus, setShareStatus] = useState("");
  const [reporting, setReporting] = useState(false);

  const handleShare = async () => {
    const shareData = {
      title: `${post.user?.name || "Yapper"}'s yap on Yappa Yappa`,
      text: post.content?.slice(0, 120) || "Check out this yap on Yappa Yappa.",
      url: `${window.location.origin}/post/${post.id}`,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
        setShareStatus("Shared");
      } else {
        await navigator.clipboard.writeText(shareData.url);
        setShareStatus("Link copied");
      }
    } catch (shareError) {
      if (shareError?.name !== "AbortError") setShareStatus("Could not share");
    }
    window.setTimeout(() => setShareStatus(""), 2200);
  };

  const handleDelete = async () => {
    setMenuOpen(false);
    try {
      await deleteFeed(post.id);
      showSuccessToast("Post deleted.");
      navigate(backPath, { replace: true });
    } catch {
      showErrorToast("Could not delete post.");
    }
  };

  const startEditing = () => {
    setEditText(post.content || "");
    setIsEditing(true);
    setMenuOpen(false);
  };

  const cancelEditing = () => {
    setIsEditing(false);
    setEditText("");
  };

  const saveEdit = async () => {
    const content = editText.trim();
    if (!content || saving) return;

    setSaving(true);
    try {
      const response = await editFeed(post.id, { content });
      const updatedPost = response.data;
      setPost((current) => ({
        ...current,
        ...updatedPost,
        content: updatedPost?.content || content,
      }));
      cancelEditing();
      showSuccessToast("Yap updated.");
    } catch (requestError) {
      showErrorToast(getRateLimitMessage(requestError, "Could not edit Yap."));
    } finally {
      setSaving(false);
    }
  };

  const toggleLike = async () => {
    if (!post) return;
    const isLiked = Boolean(post.isLiked);
    const currentCount = post._count?.likes || 0;
    setPost((current) => ({
      ...current,
      isLiked: !isLiked,
      _count: {
        ...current._count,
        likes: Math.max(0, currentCount + (isLiked ? -1 : 1)),
      },
    }));

    try {
      if (isLiked) await unlikePost(post.id);
      else await likePost(post.id);
    } catch (requestError) {
      setPost((current) => ({
        ...current,
        isLiked,
        _count: { ...current._count, likes: currentCount },
      }));
      setError(getRateLimitMessage(requestError, "Could not update the post like."));
    }
  };

  const toggleFavorite = async () => {
    if (!post) return;
    const isFavorited = Boolean(post.isFavorited);
    setPost((current) => ({ ...current, isFavorited: !isFavorited }));

    try {
      if (isFavorited) await removeFavorite(post.id);
      else await addFavorite(post.id);
    } catch (requestError) {
      setPost((current) => ({ ...current, isFavorited }));
      setError(getRateLimitMessage(requestError, "Could not update the post bookmark."));
    }
  };

  const toggleRepost = async () => {
    if (!post) return;

    const isReposted = Boolean(post.isReposted);
    const currentCount = post._count?.reposts || 0;
    setPost((current) => ({
      ...current,
      isReposted: !isReposted,
      _count: {
        ...current._count,
        reposts: Math.max(0, currentCount + (isReposted ? -1 : 1)),
      },
    }));

    try {
      if (isReposted) await removeRepost(post.id);
      else await repostPost(post.id);
    } catch (requestError) {
      setPost((current) => ({
        ...current,
        isReposted,
        _count: { ...current._count, reposts: currentCount },
      }));
      setError(getRateLimitMessage(requestError, "Could not update the repost."));
    }
  };

  const focusCommentInput = () => {
    const commentInput = document.getElementById("comment-input");
    commentInput?.scrollIntoView({ behavior: "smooth", block: "center" });
    window.setTimeout(() => commentInput?.focus(), 300);
  };

  useEffect(() => {
    const loadPost = async () => {
      try {
        const [postResponse, likesResponse, favoritesResponse, repostResponse] = await Promise.all([
          getFeedById(id),
          getLikesByPost(id),
          getFavorites(),
          getRepostStatus(id),
        ]);

        const likes = likesResponse.data?.likes || [];
        const favorites = favoritesResponse.data || [];
        const nextPost = postResponse.data;

        setPost({
          ...nextPost,
          isLiked: likes.some((like) => like.user?.id === currentUser?.id),
          isFavorited: favorites.some(
            (favorite) => favorite.postId === id || favorite.post?.id === id,
          ),
          isReposted: Boolean(repostResponse.data),
        });
      } catch {
        setError("This yap is no longer available.");
      }
    };

    loadPost()
      .catch(() => setError("This yap is no longer available."))
      .finally(() => setLoading(false));
  }, [id, currentUser?.id]);

  useEffect(() => {
    if (!menuOpen) return;

    const handleOutsideMenuClick = (event) => {
      if (!event.target.closest("[data-post-menu], [data-post-menu-trigger]")) {
        setMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideMenuClick);
    return () => document.removeEventListener("mousedown", handleOutsideMenuClick);
  }, [menuOpen]);

  useEffect(() => {
    // Stop if there is no post ID or this post was already counted.
    if (!id || countedViewFor.current === id) return;

    // Remember that this post's view has been counted.
    countedViewFor.current = id;

    // Increment the view count on the server.
    incrementView(id)
      .then((response) => {
        // Update the UI with the new count returned by the server.
        setPost((currentPost) =>
          currentPost
            ? {
                ...currentPost,
                viewCount: response.data.viewCount,
              }
            : currentPost,
        );
      })
      .catch(() => {
        // Ignore view-count errors so they do not break the post page.
      });
  }, [id]);

  if (loading)
    return (
      <div className="mx-auto max-w-2xl px-3 py-3 sm:px-0 sm:py-0">
        <div className="animate-pulse bg-neutral-200 p-8 dark:bg-neutral-900">
          <div className="h-5 w-32 rounded bg-neutral-300 dark:bg-neutral-800" />
        </div>
      </div>
    );
  if (error || !post)
    return (
      <div className="mx-auto max-w-2xl px-3 py-3 sm:px-0 sm:py-0">
        <div className="border border-black/10 p-8 text-center dark:border-neutral-800">
          <p className="text-sm text-neutral-500">{error || "Post not found."}</p>
          <Link to="/home" className="mt-4 inline-block text-sm font-semibold text-indigo-500">
            Back home
          </Link>
        </div>
      </div>
    );

  const isOwnPost = Boolean(currentUser?.id && (post.userId || post.user?.id) === currentUser.id);
  const imageUrls = post.images?.map((image) => image.url) ?? [];
  const stepLightbox = (step) =>
    setLightbox((prev) => (prev + step + imageUrls.length) % imageUrls.length);

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4 px-3 py-5 sm:px-0 sm:py-5">
      <Link
        to={backPath}
        state={{ restoreScroll: true }}
        className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-500"
      >
        <ArrowLeft className="h-4 w-4" /> {backLabel}
      </Link>
      <article className="border border-black/10 bg-white/60 p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900/60">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="h-10 w-10 overflow-hidden rounded-full bg-indigo-500/20 text-center font-bold text-indigo-600">
              {post.user?.imageUrl ? (
                <img
                  src={optimizeImage(post.user.imageUrl, 96)}
                  alt={post.user.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="flex h-full items-center justify-center">
                  {(post.user?.name || "Y")[0]}
                </span>
              )}
            </div>
            <div>
              <Link
                to={post.user?.username ? `/profile/${post.user.username}` : "/home"}
                className="text-sm font-bold"
              >
                {post.user?.name || "Yapper"}
              </Link>
              <p className="text-xs text-neutral-500">
                {new Date(post.createdAt).toLocaleString()}
              </p>
            </div>
          </div>
          {currentUser && (
            <div className="relative shrink-0">
              <button
                type="button"
                data-post-menu-trigger
                onClick={() => setMenuOpen((open) => !open)}
                className="rounded-lg p-1.5 text-neutral-400 transition-colors hover:bg-black/5 hover:text-neutral-700 dark:hover:bg-white/10 dark:hover:text-neutral-200"
                title="Post options"
                aria-label="Post options"
              >
                <MoreVertical className="h-4 w-4" />
              </button>
              {menuOpen && (
                <div
                  data-post-menu
                  className="absolute right-0 top-8 z-10 min-w-36 overflow-hidden rounded-xl border border-black/10 bg-white shadow-xl dark:border-neutral-700 dark:bg-neutral-900"
                >
                  {isOwnPost ? (
                    <>
                      <button
                        type="button"
                        onClick={startEditing}
                        className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-neutral-700 hover:bg-black/5 dark:text-neutral-200 dark:hover:bg-white/10"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          setConfirmingDelete(true);
                        }}
                        className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-red-500 hover:bg-red-500/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={handleShare}
                        className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-neutral-700 hover:bg-indigo-500/10 hover:text-indigo-600 dark:text-neutral-200 dark:hover:bg-indigo-400/10 dark:hover:text-indigo-400"
                      >
                        <Share2 className="h-3.5 w-3.5 shrink-0" />
                        <span>{shareStatus || "Share post"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          setReporting(true);
                        }}
                        className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-neutral-700 hover:bg-indigo-500/10 hover:text-indigo-600 dark:text-neutral-200 dark:hover:bg-indigo-400/10 dark:hover:text-indigo-400"
                      >
                        <Flag className="h-3.5 w-3.5 shrink-0" />
                        <span>Report post</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
        {isEditing ? (
          <div className="mt-4 space-y-2">
            <textarea
              value={editText}
              onChange={(event) => setEditText(event.target.value)}
              rows={4}
              autoFocus
              className="w-full resize-none rounded-xl border border-indigo-500/40 bg-transparent p-3 text-sm leading-relaxed text-neutral-800 outline-none dark:text-neutral-200"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={cancelEditing}
                className="rounded-lg px-3 py-1.5 text-xs text-neutral-500 hover:bg-black/5 dark:hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={saveEdit}
                disabled={!editText.trim() || saving}
                className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save changes"}
              </button>
            </div>
          </div>
        ) : (
          post.content && (
            <p className="mt-4 whitespace-pre-line text-sm leading-relaxed">
              <LinkifiedText text={post.content} />
            </p>
          )
        )}
        {post.images?.length > 0 && (
          <ImageCarousel
            images={post.images.map((image) => image.url)}
            onImageClick={(index) => setLightbox(index)}
            className="mt-4"
          />
        )}
        <div className="mt-4 flex items-center justify-between gap-1.5 border-t border-black/5 pt-3 text-xs font-semibold text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
          <button
            type="button"
            onClick={() => focusCommentInput()}
            aria-label="View comments"
            className="flex min-h-8 min-w-8 items-center justify-center gap-1.5 rounded-lg px-1.5 hover:bg-indigo-500/10 hover:text-indigo-600"
          >
            <MessageCircle className="h-4 w-4" />
            <span>{post._count?.comments || 0}</span>
          </button>
          <button
            type="button"
            onClick={toggleRepost}
            aria-label={post.isReposted ? "Remove repost" : "Repost post"}
            className={`flex min-h-8 min-w-8 items-center justify-center gap-1.5 rounded-lg px-1.5 hover:bg-indigo-500/10 hover:text-indigo-600 ${post.isReposted ? "text-emerald-600 dark:text-emerald-400" : ""}`}
          >
            <Repeat2 className="h-4 w-4" />
            <span>{post._count?.reposts || 0}</span>
          </button>
          <button
            type="button"
            onClick={toggleLike}
            aria-label={post.isLiked ? "Unlike post" : "Like post"}
            className={`flex min-h-8 min-w-8 items-center justify-center gap-1.5 rounded-lg px-1.5 hover:bg-rose-500/10 hover:text-rose-500 ${post.isLiked ? "text-rose-500" : ""}`}
          >
            <Heart className={`h-4 w-4 ${post.isLiked ? "fill-current" : ""}`} />
            <span>{post._count?.likes || 0}</span>
          </button>
          <button
            type="button"
            aria-label="View post activity"
            className="flex min-h-8 min-w-8 items-center justify-center gap-1.5 rounded-lg px-1.5 hover:bg-indigo-500/10 hover:text-indigo-600"
          >
            <ChartColumn className="h-4 w-4" />
            <span>{post.viewCount || 0}</span>
          </button>

          <button
            type="button"
            onClick={toggleFavorite}
            aria-label={post.isFavorited ? "Remove post bookmark" : "Bookmark post"}
            className={`flex min-h-8 min-w-8 items-center justify-center rounded-lg px-1.5 hover:bg-indigo-500/10 hover:text-indigo-600 ${post.isFavorited ? "text-indigo-600 dark:text-indigo-400" : ""}`}
          >
            <Bookmark className={`h-4 w-4 ${post.isFavorited ? "fill-current" : ""}`} />
          </button>
        </div>
      </article>
      <CommentSection postId={post.id} />
      {reporting && (
        <ReportModal
          postId={post.id}
          onClose={() => setReporting(false)}
          onSubmitted={() => showSuccessToast("Report submitted. Thanks for letting us know.")}
        />
      )}
      {confirmingDelete && (
        <ConfirmDeleteModal onConfirm={handleDelete} onClose={() => setConfirmingDelete(false)} />
      )}
      {lightbox !== null && (
        <ImageLightbox
          images={imageUrls}
          currentIndex={lightbox}
          onClose={() => setLightbox(null)}
          onPrevious={() => stepLightbox(-1)}
          onNext={() => stepLightbox(1)}
        />
      )}
    </div>
  );
}
