import { connectMongo } from '@/lib/mongo'
import { CarrierDocument } from '@/models/CarrierDocument'
import { CarrierInsurance } from '@/models/CarrierInsurance'
import { toObjectId, toRow } from '@/lib/plugins/serialize'
import { writeAudit } from '@/lib/plugins/audit'

export async function adminReviewDocument(documentId, status, reviewedAt) {
  await connectMongo()
  if (!['approved', 'disapproved'].includes(status)) {
    throw new Error('Invalid status')
  }
  const before = await CarrierDocument.findById(toObjectId(documentId)).lean()
  if (!before) throw new Error('Document not found')
  const doc = await CarrierDocument.findByIdAndUpdate(
    toObjectId(documentId),
    {
      $set: {
        status,
        reviewed_at: reviewedAt ? new Date(reviewedAt) : new Date(),
      },
    },
    { returnDocument: 'after' },
  )
  await writeAudit({
    action: 'status_change',
    collection: 'carrier_documents',
    documentId: doc._id,
    documentNumericId: doc.numericId,
    before: toRow(before, { stripSecrets: true }),
    after: toRow(doc, { stripSecrets: true }),
    meta: { rpc: 'admin_review_document' },
  })
  return toRow(doc)
}

export async function adminReviewInsurance(insuranceId, status, reviewedAt) {
  await connectMongo()
  if (!['approved', 'disapproved'].includes(status)) {
    throw new Error('Invalid status')
  }
  const before = await CarrierInsurance.findById(toObjectId(insuranceId)).lean()
  if (!before) throw new Error('Insurance not found')
  const doc = await CarrierInsurance.findByIdAndUpdate(
    toObjectId(insuranceId),
    {
      $set: {
        status,
        reviewed_at: reviewedAt ? new Date(reviewedAt) : new Date(),
      },
    },
    { returnDocument: 'after' },
  )
  await writeAudit({
    action: 'status_change',
    collection: 'carrier_insurance',
    documentId: doc._id,
    documentNumericId: doc.numericId,
    before: toRow(before, { stripSecrets: true }),
    after: toRow(doc, { stripSecrets: true }),
    meta: { rpc: 'admin_review_insurance' },
  })
  return toRow(doc)
}
