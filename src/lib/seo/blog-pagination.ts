export function getBlogPaginationHrefs(page: number, totalPages: number) {
  if (!Number.isInteger(page) || !Number.isInteger(totalPages) || page < 1 || totalPages < 1 || page > totalPages) {
    return { previous: null, next: null };
  }

  return {
    previous: page > 1 ? (page === 2 ? "/blogs" : `/blogs?page=${page - 1}`) : null,
    next: page < totalPages ? `/blogs?page=${page + 1}` : null,
  };
}

export function getBlogPageRedirect(page: number, totalPages: number) {
  if (!(page > Math.max(1, totalPages))) return null;
  return totalPages > 1 ? `/blogs?page=${totalPages}` : "/blogs";
}
