import { useEffect, useState } from "react";
import PostCard from "../components/PostCard";
import UserPostSkeleton from "../components/UserPostSkeleton";
import ImageLightbox from "../components/ImageLightbox";
import { getMyLikes, likePost, unlikePost } from "../api/like";
import { deleteFeed, editFeed } from "../api/post";
import { addFavorite, removeFavorite } from "../api/favorite";
import { useAuth } from "../hooks/useAuth";
import { showErrorToast, showSuccessToast } from "../utils/toast";
import { getRateLimitMessage } from "../utils/errors";

export default function Liked() {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [likingPostIds, setLikingPostIds] = useState(new Set());
  const [favoritingPostIds, setFavoritingPostIds] = useState(new Set());
  const [openMenuPostId, setOpenMenuPostId] = useState(null);
  const [editingPostId, setEditingPostId] = useState(null);
  const [editText, setEditText] = useState("");
  const [activeModal, setActiveModal] = useState({ isOpen: false, images: [], currentIndex: 0 });

  useEffect(() => {
    let ignore = false;

    const load = async () => {
      setLoading(true);
      try {
        const res = await getMyLikes({ page });
        if (ignore) return;
        setPosts((prev) => (page === 1 ? res.data.posts : [...prev, ...res.data.posts]));
        setHasMore(res.data.hasMore);
      } catch {
        if (!ignore) setError(true);
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    load();
    return () => {
      ignore = true;
    };
  }, [page]);

  const idOf = (post) => post._id || post.id;

  const withSet = (setter, id, add) =>
    setter((ids) => {
      const next = new Set(ids);
      if (add) next.add(id);
      else next.delete(id);
      return next;
    });

  const handleLikeToggle = async (postId, isLiked) => {
    if (likingPostIds.has(postId)) return;

    const previous = posts;
    withSet(setLikingPostIds, postId, true);
    setPosts((current) =>
      current.map((post) => {
        if (idOf(post) !== postId) return post;
        const count = Math.max(0, (post._count?.likes ?? 0) + (isLiked ? -1 : 1));
        return { ...post, isLiked: !isLiked, _count: { ...post._count, likes: count } };
      }),
    );

    try {
      if (isLiked) await unlikePost(postId);
      else await likePost(postId);
    } catch (err) {
      setPosts(previous);
      showErrorToast(getRateLimitMessage(err, "Could not update like."));
    } finally {
      withSet(setLikingPostIds, postId, false);
    }
  };

  const handleFavoriteToggle = async (postId, isFavorited) => {
    if (favoritingPostIds.has(postId)) return;

    const previous = posts;
    withSet(setFavoritingPostIds, postId, true);
    setPosts((current) =>
      current.map((post) =>
        idOf(post) === postId ? { ...post, isFavorited: !isFavorited } : post,
      ),
    );

    try {
      if (isFavorited) await removeFavorite(postId);
      else await addFavorite(postId);
    } catch (err) {
      setPosts(previous);
      showErrorToast(getRateLimitMessage(err, "Failed to update the post favorite."));
    } finally {
      withSet(setFavoritingPostIds, postId, false);
    }
  };

  const startEditing = (post) => {
    setEditingPostId(idOf(post));
    setEditText(post.content || "");
    setOpenMenuPostId(null);
  };

  const cancelEditing = () => {
    setEditingPostId(null);
    setEditText("");
  };

  const handleEdit = async (postId) => {
    if (!editText.trim()) return;
    try {
      const response = await editFeed(postId, { content: editText.trim() });
      const updated = response.data?.data || response.data || response;
      setPosts((current) =>
        current.map((post) =>
          idOf(post) === postId
            ? { ...post, ...updated, content: updated.content || editText.trim() }
            : post,
        ),
      );
      cancelEditing();
      showSuccessToast("Yap updated.");
    } catch (err) {
      showErrorToast(getRateLimitMessage(err, "Could not edit Yap."));
    }
  };

  const handleDelete = async (postId) => {
    try {
      await deleteFeed(postId);
      setPosts((current) => current.filter((post) => idOf(post) !== postId));
      showSuccessToast("Post deleted.");
    } catch {
      showErrorToast("Could not delete post.");
    }
  };

  const openModal = (images, index) =>
    setActiveModal({ isOpen: true, images, currentIndex: index });
  const closeModal = () => setActiveModal({ isOpen: false, images: [], currentIndex: 0 });
  const prevImage = () =>
    setActiveModal((m) => ({
      ...m,
      currentIndex: m.currentIndex === 0 ? m.images.length - 1 : m.currentIndex - 1,
    }));
  const nextImage = () =>
    setActiveModal((m) => ({
      ...m,
      currentIndex: m.currentIndex === m.images.length - 1 ? 0 : m.currentIndex + 1,
    }));

  if (error) return <p>Something went wrong.</p>;
  if (loading && posts.length === 0)
    return (
      <div>
        {Array.from({ length: 8 }, (_, i) => (
          <UserPostSkeleton key={i} />
        ))}
      </div>
    );
  if (posts.length === 0) return <p>You haven't liked any posts yet.</p>;

  return (
    <div>
      {posts.map((post) => (
        <PostCard
          key={idOf(post)}
          post={post}
          currentUser={user}
          openMenuPostId={openMenuPostId}
          setOpenMenuPostId={setOpenMenuPostId}
          editingPostId={editingPostId}
          editText={editText}
          setEditText={setEditText}
          startEditing={startEditing}
          cancelEditing={cancelEditing}
          handleEdit={handleEdit}
          handleDelete={handleDelete}
          handleLikeToggle={handleLikeToggle}
          likingPostIds={likingPostIds}
          handleFavoriteToggle={handleFavoriteToggle}
          favoritingPostIds={favoritingPostIds}
          openModal={openModal}
          postDetailFrom="/history"
        />
      ))}

      {hasMore && (
        <button onClick={() => setPage((p) => p + 1)} disabled={loading}>
          {loading ? "Loading..." : "Load more"}
        </button>
      )}

      <ImageLightbox
        images={activeModal.images}
        currentIndex={activeModal.currentIndex}
        onClose={closeModal}
        onPrevious={prevImage}
        onNext={nextImage}
      />
    </div>
  );
}
