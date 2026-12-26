// React's HTML hydration must use a deterministic snapshot, even if the
// shared browser query has already completed before this consumer mounts.
type CategoryQueryState<T> = {
  data: T | undefined;
  isPending: boolean;
  isError: boolean;
};

export function categoryQueryView<T>(hydrated: boolean, query: CategoryQueryState<T>): CategoryQueryState<T> {
  if (!hydrated) return { data: undefined, isPending: true, isError: false };
  return { data: query.data, isPending: query.isPending, isError: query.isError };
}
