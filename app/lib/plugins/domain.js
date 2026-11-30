import { withNumericId } from '@/lib/plugins/numericId'
import { withSoftDelete } from '@/lib/plugins/softDelete'
import { withAudit } from '@/lib/plugins/audit'

/** Apply dual-ID + soft-delete + audit to a domain schema. */
export function applyDomainPlugins(schema, collectionName) {
  withNumericId(schema, collectionName)
  withSoftDelete(schema)
  withAudit(schema, collectionName)
}
