interface ProductGridSkeletonProps {
  count?: number;
}

/** Shimmering placeholder cards while the catalogue "loads". */
export function ProductGridSkeleton({ count = 8 }: ProductGridSkeletonProps) {
  return (
    <div className="product-grid" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading products…</span>
      {Array.from({ length: count }, (_, index) => (
        <div className="skeleton-card" key={index} aria-hidden="true">
          <div className="skeleton skeleton--media" />
          <div className="skeleton-card__body">
            <div className="skeleton skeleton--line" style={{ width: '38%' }} />
            <div className="skeleton skeleton--line skeleton--title" style={{ width: '86%' }} />
            <div className="skeleton skeleton--line" style={{ width: '64%' }} />
            <div className="skeleton skeleton--btn" />
          </div>
        </div>
      ))}
    </div>
  );
}
