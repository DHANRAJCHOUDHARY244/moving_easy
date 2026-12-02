'use client'

import { Children, useEffect, useState } from 'react'
import ClientPagination from '@/components/ClientPagination'

/**
 * Client-side slice of an in-memory list. Default 10 per page.
 *
 * Two usage modes:
 * 1. From Client Components — render prop: `(pageItems) => …` with `items={[...]}`
 * 2. From Server Components — pass mapped element children (functions cannot cross
 *    the RSC → client boundary):
 *    `<PaginatedItems>{items.map((x) => <Row key={x.id} … />)}</PaginatedItems>`
 */
export default function PaginatedItems({
  items = [],
  pageSize = 10,
  resetKey,
  children,
}) {
  const [page, setPage] = useState(1)
  const isRenderProp = typeof children === 'function'
  const childArray = isRenderProp ? null : Children.toArray(children)
  const total = isRenderProp ? (items?.length ?? 0) : (childArray?.length ?? 0)
  const totalPages = Math.max(1, Math.ceil(total / pageSize) || 1)
  const safePage = Math.min(page, totalPages)

  useEffect(() => {
    setPage(1)
  }, [resetKey, pageSize, total])

  const start = (safePage - 1) * pageSize
  const end = start + pageSize

  return (
    <>
      {isRenderProp
        ? children((items ?? []).slice(start, end))
        : childArray.slice(start, end)}
      <ClientPagination
        page={safePage}
        pageSize={pageSize}
        total={total}
        onPageChange={setPage}
      />
    </>
  )
}
