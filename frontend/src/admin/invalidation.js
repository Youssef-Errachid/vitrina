// Every admin create/update/delete can affect any of these list/detail queries.
// Invalidating the prefixes keeps all mounted and cached views consistent.
const ADMIN_QUERY_KEYS = [
  ['products'],
  ['product'],
  ['categories'],
  ['category-options'],
  ['stats'],
  ['orders'],
]

export function invalidateAdminQueries(queryClient) {
  for (const queryKey of ADMIN_QUERY_KEYS) {
    queryClient.invalidateQueries({ queryKey })
  }
}
