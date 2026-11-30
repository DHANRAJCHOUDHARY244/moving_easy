/** Parse ?page=&pageSize= for server list pages. Default size is 10. */
export function parseListPage(
  sp,
  { defaultSize = 10, sizes = [10, 25, 50] } = {},
) {
  const pageSizeRaw = Number(sp?.pageSize)
  const pageSize = sizes.includes(pageSizeRaw) ? pageSizeRaw : defaultSize
  const page = Math.max(1, Number(sp?.page) || 1)
  return { page, pageSize }
}
