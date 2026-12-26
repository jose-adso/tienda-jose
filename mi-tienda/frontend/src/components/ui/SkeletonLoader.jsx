const Skeleton = ({ className = '' }) => <div className={`skeleton ${className}`} />;

export const ProductCardSkeleton = () => (
  <div className="space-y-3">
    <Skeleton className="aspect-[4/5] w-full" />
    <Skeleton className="h-4 w-3/4" />
    <Skeleton className="h-4 w-1/3" />
  </div>
);

export const ProductGridSkeleton = ({ count = 8, className = 'product-grid' }) => (
  <div className={className} role="status" aria-label="Cargando productos">
    {Array.from({ length: count }).map((_, i) => (
      <ProductCardSkeleton key={i} />
    ))}
  </div>
);

export const ProductDetailSkeleton = () => (
  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-14" role="status" aria-label="Cargando producto">
    <Skeleton className="aspect-square w-full" />
    <div className="space-y-4">
      <Skeleton className="h-10 w-3/4" />
      <Skeleton className="h-8 w-1/3" />
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-12 w-full" />
    </div>
  </div>
);

export { Skeleton };
