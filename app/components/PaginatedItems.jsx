'use client'

import { useEffect, useState } from 'react'
import ClientPagination from '@/components/ClientPagination'

/**
 * Client-side slice of an in-memory list. Default 10 per page.
 * `children` is a render function: (pageItems) => ReactNode
 */
export default function PaginatedItems({
  items = [],
  pageSize = 10,
  resetKey,
  children,
}) {
  const [page, setPage] = useState(1)
  const total = items?.length ?? 0
  const totalPages = Math.max(1, Math.ceil(total / pageSize) || 1)
  const safePage = Math.min(page, totalPages)

  useEffect(() => {
    setPage(1)
  }, [resetKey, pageSize, total])

  const start = (safePage - 1) * pageSize
  const pageItems = (items ?? []).slice(start, start + pageSize)

  return (
    <>
      {typeof children === 'function' ? children(pageItems) : children}
      <ClientPagination
        page={safePage}
        pageSize={pageSize}
        total={total}
        onPageChange={setPage}
      />
    </>
  )
}
