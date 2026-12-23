import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { optimizeImage } from "../utils/image";

export default function ImageCarousel({ images, onImageClick, className = "" }) {
  const trackRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [singleLoaded, setSingleLoaded] = useState(false);
  const count = images.length;

  const stop = (event) => event.stopPropagation();

  const openImage = (event, i) => {
    stop(event);
    onImageClick?.(i);
  };

  // A single image is never cropped; space is reserved until it loads.
  if (count === 1) {
    return (
      <div className={`max-w-[520px] ${className}`}>
        <button
          type="button"
          onClick={(event) => openImage(event, 0)}
          className={`block w-fit max-w-full cursor-pointer ${
            singleLoaded
              ? ""
              : "min-h-[260px] min-w-[260px] rounded-2xl bg-neutral-100 dark:bg-neutral-900"
          }`}
        >
          <img
            src={optimizeImage(images[0], 1000)}
            alt="Attachment"
            loading="lazy"
            decoding="async"
            onLoad={() => setSingleLoaded(true)}
            className="block max-h-[510px] max-w-full rounded-2xl border border-black/10 object-contain dark:border-neutral-800"
          />
        </button>
      </div>
    );
  }

  // Two images side by side, with a fixed ratio so nothing jumps after load.
  if (count === 2) {
    return (
      <div className={`max-w-[520px] ${className}`}>
        <div
          style={{ aspectRatio: 16 / 9 }}
          className="grid w-full grid-cols-2 grid-rows-1 gap-0.5 overflow-hidden rounded-2xl border border-black/10 dark:border-neutral-800"
        >
          {images.map((src, i) => (
            <button
              type="button"
              key={`${src}-${i}`}
              onClick={(event) => openImage(event, i)}
              className="h-full min-h-0 w-full cursor-pointer overflow-hidden bg-neutral-100 dark:bg-neutral-950"
            >
              <img
                src={optimizeImage(src, 800)}
                alt={`Attachment ${i + 1} of ${count}`}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      </div>
    );
  }

  // 3+ images: a horizontal strip where each image keeps its own width.
  const updateArrows = () => {
    const track = trackRef.current;
    if (!track) return;
    const { scrollLeft, scrollWidth, clientWidth } = track;
    setCanScrollLeft(scrollLeft > 0);
    // 1px of slack: zoomed screens report fractional scroll positions.
    setCanScrollRight(scrollWidth - clientWidth - scrollLeft > 1);
  };

  const scrollStrip = (event, direction) => {
    stop(event);
    const track = trackRef.current;
    if (!track) return;
    track.scrollBy({
      left: direction * track.clientWidth * 0.8,
      behavior: "smooth",
    });
  };

  return (
    <div className={`w-full min-w-0 ${className}`}>
      <div className="relative">
        <div
          ref={trackRef}
          onScroll={updateArrows}
          className="flex snap-x snap-mandatory gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {images.map((src, i) => (
            <button
              type="button"
              key={`${src}-${i}`}
              onClick={(event) => openImage(event, i)}
              className="shrink-0 cursor-pointer snap-start"
            >
              <img
                src={optimizeImage(src, 1000)}
                alt={`Attachment ${i + 1} of ${count}`}
                loading="lazy"
                decoding="async"
                onLoad={updateArrows}
                className="block h-[300px] w-auto max-w-none rounded-2xl border border-black/10 object-cover dark:border-neutral-800 sm:h-[410px]"
              />
            </button>
          ))}
        </div>

        {canScrollLeft && (
          <button
            type="button"
            aria-label="Scroll images left"
            onClick={(event) => scrollStrip(event, -1)}
            className="absolute left-2 top-1/2 hidden -translate-y-1/2 rounded-full bg-black/60 p-1.5 text-white hover:bg-black/80 sm:block"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}
        {canScrollRight && (
          <button
            type="button"
            aria-label="Scroll images right"
            onClick={(event) => scrollStrip(event, 1)}
            className="absolute right-2 top-1/2 hidden -translate-y-1/2 rounded-full bg-black/60 p-1.5 text-white hover:bg-black/80 sm:block"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
