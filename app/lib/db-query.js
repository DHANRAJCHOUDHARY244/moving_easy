import mongoose from 'mongoose'
import { connectMongo } from '@/lib/mongo'
import { MODEL_MAP, RELATIONS } from '@/models/index'
import { maybeObjectId, toObjectId, toRow } from '@/lib/plugins/serialize'
import { writeAudit } from '@/lib/plugins/audit'

const ID_FIELDS = new Set([
  'id',
  '_id',
  'user_id',
  'customer_id',
  'carrier_id',
  'job_id',
  'quote_id',
  'booking_id',
  'conversation_id',
  'message_id',
  'sender_id',
  'document_id',
])

function mapFilterKey(key) {
  return key === 'id' ? '_id' : key
}

function normalizeFilterValue(key, value) {
  const field = mapFilterKey(key)
  if (ID_FIELDS.has(key) || ID_FIELDS.has(field) || field.endsWith('_id')) {
    return maybeObjectId(value)
  }
  if (
    (field.endsWith('_at') || field === 'expires_at' || field === 'created_at') &&
    typeof value === 'string'
  ) {
    const d = new Date(value)
    if (!Number.isNaN(d.getTime())) return d
  }
  return value
}

function normalizeDoc(doc) {
  if (!doc || typeof doc !== 'object') return doc
  const out = {}
  for (const [k, v] of Object.entries(doc)) {
    if (k === 'id') {
      out._id = toObjectId(v)
      continue
    }
    if (v === undefined) continue
    if (
      ID_FIELDS.has(k) ||
      k.endsWith('_id') ||
      (typeof v === 'string' && mongoose.Types.ObjectId.isValid(v) && k !== 'email')
    ) {
      // only coerce known id-like fields
      if (ID_FIELDS.has(k) || k.endsWith('_id')) {
        out[k] = maybeObjectId(v)
        continue
      }
    }
    out[k] = v
  }
  return out
}

function parseSelect(selectStr) {
  if (!selectStr || selectStr === '*') {
    return { fields: null, embeds: [] }
  }
  // Split on commas that are not inside embed parentheses so
  // `jobs(pickup_address, delivery_address)` stays one part.
  const parts = []
  let buf = ''
  let depth = 0
  for (const ch of String(selectStr)) {
    if (ch === '(') depth += 1
    else if (ch === ')') depth = Math.max(0, depth - 1)
    if (ch === ',' && depth === 0) {
      const piece = buf.trim()
      if (piece) parts.push(piece)
      buf = ''
      continue
    }
    buf += ch
  }
  const tail = buf.trim()
  if (tail) parts.push(tail)

  const fields = []
  const embeds = []
  for (const part of parts) {
    const m = part.match(/^(\w+)\s*\(([*]|[^)]+)\)$/)
    if (m) {
      const name = m[1]
      const inner = m[2].trim()
      embeds.push({
        name,
        countOnly: inner === 'count',
        fields:
          inner === '*' || inner === 'count'
            ? null
            : inner.split(',').map((s) => s.trim()).filter(Boolean),
      })
    } else if (part !== '*') {
      fields.push(part === 'id' ? '_id' : part)
    } else {
      fields.push('*')
    }
  }
  const hasStar = fields.includes('*') || fields.length === 0
  return {
    fields: hasStar ? null : fields,
    embeds,
  }
}

function applyProjection(query, fields) {
  if (!fields) return query
  const proj = {}
  for (const f of fields) {
    if (f === '_id' || f === 'id') proj._id = 1
    else proj[f] = 1
  }
  if (!proj._id) proj._id = 1
  return query.select(proj)
}

async function hydrateEmbeds(table, rows, embeds) {
  if (!embeds?.length || !rows?.length) return rows
  const rels = RELATIONS[table] || {}
  const out = rows.map((r) => ({ ...r }))

  for (const emb of embeds) {
    const rel = rels[emb.name]
    if (!rel) continue

    if (emb.countOnly && rel.many && rel.foreign) {
      const ids = out.map((r) => toObjectId(r.id))
      const counts = await rel.model.aggregate([
        { $match: { [rel.foreign]: { $in: ids }, deletedAt: null } },
        { $group: { _id: `$${rel.foreign}`, count: { $sum: 1 } } },
      ])
      const map = Object.fromEntries(counts.map((c) => [String(c._id), c.count]))
      for (const row of out) {
        row[emb.name] = [{ count: map[row.id] || 0 }]
      }
      continue
    }

    if (rel.many && rel.foreign) {
      const ids = out.map((r) => toObjectId(r.id))
      let q = rel.model.find({ [rel.foreign]: { $in: ids } })
      if (emb.fields) q = applyProjection(q, emb.fields.map((f) => (f === 'id' ? '_id' : f)))
      const children = (await q.lean()).map((d) => toRow(d))
      for (const row of out) {
        row[emb.name] = children.filter((c) => String(c[rel.foreign]) === row.id)
      }
      continue
    }

    if (!rel.many && rel.local) {
      const ids = [
        ...new Set(
          out.map((r) => r[rel.local]).filter(Boolean).map((id) => String(id)),
        ),
      ]
      let q = rel.model.find({ _id: { $in: ids.map(toObjectId) } }).setOptions({
        withDeleted: true,
      })
      if (emb.fields) q = applyProjection(q, emb.fields.map((f) => (f === 'id' ? '_id' : f)))
      const related = (await q.lean()).map((d) => toRow(d))
      const byId = Object.fromEntries(related.map((r) => [r.id, r]))
      for (const row of out) {
        const key = row[rel.local] != null ? String(row[rel.local]) : null
        row[emb.name] = key ? byId[key] || null : null
      }
    }
  }
  return out
}

class QueryBuilder {
  constructor(table, model) {
    this.table = table
    this.model = model
    this._filters = {}
    this._or = null
    this._select = null
    const selectOpts = { count: null }
    this._selectOpts = selectOpts
    this._order = null
    this._limit = null
    this._offset = null
    this._single = false
    this._maybeSingle = false
    this._withDeleted = false
    this._includeDeleted = false
  }

  select(columns, opts = {}) {
    this._select = columns
    this._selectOpts = opts || {}
    this._head = !!opts.head
    return this
  }

  eq(column, value) {
    this._filters[mapFilterKey(column)] = normalizeFilterValue(column, value)
    return this
  }

  neq(column, value) {
    this._filters[mapFilterKey(column)] = {
      $ne: normalizeFilterValue(column, value),
    }
    return this
  }

  gt(column, value) {
    this._filters[mapFilterKey(column)] = { $gt: value }
    return this
  }

  gte(column, value) {
    this._filters[mapFilterKey(column)] = { $gte: value }
    return this
  }

  lt(column, value) {
    this._filters[mapFilterKey(column)] = { $lt: value }
    return this
  }

  lte(column, value) {
    this._filters[mapFilterKey(column)] = { $lte: value }
    return this
  }

  in(column, values) {
    this._filters[mapFilterKey(column)] = {
      $in: normalizeFilterValue(column, values),
    }
    return this
  }

  is(column, value) {
    const key = mapFilterKey(column)
    if (value === null) this._filters[key] = null
    else this._filters[key] = value
    return this
  }

  not(column, operator, value) {
    // supabase .not('col', 'is', null) etc.
    const key = mapFilterKey(column)
    if (operator === 'is' && value === null) {
      this._filters[key] = { $ne: null }
    } else if (operator === 'eq') {
      this._filters[key] = { $ne: normalizeFilterValue(column, value) }
    } else if (operator === 'in') {
      this._filters[key] = { $nin: normalizeFilterValue(column, value) }
    }
    return this
  }

  or(expr) {
    // simple: "a.eq.x,b.eq.y" supabase format — best-effort
    if (typeof expr === 'string') {
      const parts = expr.split(',').map((p) => p.trim())
      const or = []
      for (const p of parts) {
        const m = p.match(/^(\w+)\.(eq|neq|is)\.(.*)$/)
        if (!m) continue
        const [, col, op, raw] = m
        const key = mapFilterKey(col)
        const val = raw === 'null' ? null : normalizeFilterValue(col, raw)
        if (op === 'eq') or.push({ [key]: val })
        else if (op === 'neq') or.push({ [key]: { $ne: val } })
        else if (op === 'is') or.push({ [key]: val })
      }
      if (or.length) this._or = or
    }
    return this
  }

  ilike(column, pattern) {
    const key = mapFilterKey(column)
    const escaped = String(pattern)
      .replace(/%/g, '.*')
      .replace(/_/g, '.')
    this._filters[key] = { $regex: new RegExp(`^${escaped}$`, 'i') }
    return this
  }

  order(column, opts = {}) {
    const key = mapFilterKey(column)
    const dir = opts.ascending === false ? -1 : 1
    this._order = this._order || {}
    this._order[key] = dir
    return this
  }

  limit(n) {
    this._limit = n
    return this
  }

  range(from, to) {
    this._offset = from
    this._limit = to - from + 1
    return this
  }

  single() {
    this._single = true
    this._limit = 1
    return this
  }

  maybeSingle() {
    this._maybeSingle = true
    this._limit = 1
    return this
  }

  match(obj) {
    for (const [k, v] of Object.entries(obj || {})) {
      this.eq(k, v)
    }
    return this
  }

  _buildFilter() {
    const filter = { ...this._filters }
    if (this._or) filter.$or = this._or
    // Soft-delete models: exclude deleted unless opted in (updateMany has no find hook)
    const hasSoft = this.model.schema.path('deletedAt') != null
    if (
      hasSoft &&
      !this._withDeleted &&
      !this._includeDeleted &&
      filter.deletedAt === undefined
    ) {
      filter.deletedAt = null
    }
    return filter
  }

  _queryOptions() {
    const opts = {}
    if (this._withDeleted || this._includeDeleted) opts.withDeleted = true
    return opts
  }

  async _execFind() {
    await connectMongo()
    const wantCount = this._selectOpts?.count === 'exact'
    let count = null
    if (wantCount || this._head) {
      count = await this.model.countDocuments(
        this._buildFilter(),
        this._queryOptions(),
      )
    }
    if (this._head) {
      return { data: null, error: null, count }
    }

    const { fields, embeds } = parseSelect(this._select)
    let q = this.model.find(this._buildFilter(), null, this._queryOptions())
    q = applyProjection(q, fields)
    if (this._order) q = q.sort(this._order)
    if (this._offset) q = q.skip(this._offset)
    if (this._limit != null) q = q.limit(this._limit)
    const lean = await q.lean()
    let rows = lean.map((d) => toRow(d))
    rows = await hydrateEmbeds(this.table, rows, embeds)

    if (this._single) {
      if (!rows.length) {
        return { data: null, error: { message: 'Row not found', code: 'PGRST116' }, count }
      }
      return { data: rows[0], error: null, count }
    }
    if (this._maybeSingle) {
      return { data: rows[0] || null, error: null, count }
    }
    return { data: rows, error: null, count }
  }

  // Thenable so `await db.from().select().eq()` works
  then(resolve, reject) {
    return this._execFind().then(resolve, reject)
  }

  async insert(payload, opts = {}) {
    await connectMongo()
    const rows = Array.isArray(payload) ? payload : [payload]
    const docs = rows.map((r) => normalizeDoc(r))
    try {
      const created = await this.model.create(docs)
      const list = (Array.isArray(created) ? created : [created]).map((d) =>
        toRow(d),
      )
      if (opts.returning === 'minimal') {
        return { data: null, error: null }
      }
      // supabase default returns rows; .select() after insert chains — handle via returning
      return {
        data: Array.isArray(payload) ? list : list[0],
        error: null,
      }
    } catch (err) {
      return { data: null, error: mapMongoError(err) }
    }
  }

  /** supabase: .insert(...).select().single() */
  selectAfterWrite(columns) {
    this._select = columns
    return this
  }

  async update(payload) {
    await connectMongo()
    const patch = normalizeDoc(payload)
    delete patch._id
    try {
      const filter = this._buildFilter()
      const beforeDocs = await this.model
        .find(filter, null, this._queryOptions())
        .lean()

      if (this._single || this._maybeSingle || this._limit === 1) {
        const doc = await this.model
          .findOneAndUpdate(filter, { $set: patch }, {
            returnDocument: 'after',
            ...this._queryOptions(),
          })
          .lean()
        if (!doc && this._single) {
          return { data: null, error: { message: 'Row not found', code: 'PGRST116' } }
        }
        if (doc) {
          await writeAudit({
            action: 'update',
            collection: this.table,
            documentId: doc._id,
            documentNumericId: doc.numericId ?? null,
            before: beforeDocs[0] ? toRow(beforeDocs[0], { stripSecrets: true }) : null,
            after: toRow(doc, { stripSecrets: true }),
          })
        }
        return { data: doc ? toRow(doc) : null, error: null }
      }

      const result = await this.model.updateMany(filter, { $set: patch }, this._queryOptions())
      for (const b of beforeDocs) {
        await writeAudit({
          action: 'update',
          collection: this.table,
          documentId: b._id,
          documentNumericId: b.numericId ?? null,
          before: toRow(b, { stripSecrets: true }),
          after: { ...toRow(b, { stripSecrets: true }), ...patch },
        })
      }
      return { data: null, error: null, count: result.modifiedCount }
    } catch (err) {
      return { data: null, error: mapMongoError(err) }
    }
  }

  async upsert(payload, opts = {}) {
    await connectMongo()
    const rows = Array.isArray(payload) ? payload : [payload]
    const onConflict = opts.onConflict || 'id'
    const conflictKeys = String(onConflict)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

    const results = []
    try {
      for (const row of rows) {
        const doc = normalizeDoc(row)
        const filter = {}
        for (const key of conflictKeys) {
          const mk = mapFilterKey(key)
          filter[mk] = doc[mk] ?? doc[key]
        }
        const updated = await this.model
          .findOneAndUpdate(
            filter,
            { $set: doc },
            { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true },
          )
          .lean()
        results.push(toRow(updated))
      }
      return {
        data: Array.isArray(payload) ? results : results[0],
        error: null,
      }
    } catch (err) {
      return { data: null, error: mapMongoError(err) }
    }
  }

  async delete() {
    await connectMongo()
    try {
      const filter = this._buildFilter()
      const docs = await this.model.find(filter, null, this._queryOptions()).lean()
      const hasSoft =
        this.model.schema.path('deletedAt') != null

      if (hasSoft) {
        await this.model.updateMany(filter, {
          $set: { deletedAt: new Date(), deletedBy: null, deletedReason: null },
        })
        for (const d of docs) {
          await writeAudit({
            action: 'soft_delete',
            collection: this.table,
            documentId: d._id,
            documentNumericId: d.numericId ?? null,
            before: toRow(d, { stripSecrets: true }),
            after: null,
          })
        }
      } else {
        await this.model.deleteMany(filter)
        for (const d of docs) {
          await writeAudit({
            action: 'hard_delete',
            collection: this.table,
            documentId: d._id,
            before: toRow(d, { stripSecrets: true }),
            after: null,
          })
        }
      }
      return { data: null, error: null, count: docs.length }
    } catch (err) {
      return { data: null, error: mapMongoError(err) }
    }
  }
}

function mapMongoError(err) {
  if (!err) return { message: 'Unknown error' }
  if (err.code === 11000) {
    return { message: err.message, code: '23505', details: err.keyValue }
  }
  return { message: err.message, code: err.code }
}

/**
 * Chainable insert that supports .insert(x).select().single()
 */
class InsertBuilder {
  constructor(table, model, payload, opts = {}) {
    this.table = table
    this.model = model
    this.payload = payload
    this.opts = opts
    this._select = '*'
    this._single = false
    this._maybeSingle = false
  }

  select(columns = '*') {
    this._select = columns
    return this
  }

  single() {
    this._single = true
    return this
  }

  maybeSingle() {
    this._maybeSingle = true
    return this
  }

  then(resolve, reject) {
    return this._run().then(resolve, reject)
  }

  async _run() {
    await connectMongo()
    const rows = Array.isArray(this.payload) ? this.payload : [this.payload]
    try {
      const created = await this.model.create(rows.map(normalizeDoc))
      const list = (Array.isArray(created) ? created : [created]).map((d) =>
        toRow(d),
      )
      // optional field projection ignored for simplicity after insert
      if (this._single || this._maybeSingle || !Array.isArray(this.payload)) {
        return { data: list[0] || null, error: null }
      }
      return { data: list, error: null }
    } catch (err) {
      return { data: null, error: mapMongoError(err) }
    }
  }
}

class UpdateBuilder extends QueryBuilder {
  constructor(table, model, payload) {
    super(table, model)
    this._updatePayload = payload
    this._returnSelect = false
  }

  select(columns) {
    this._returnSelect = true
    this._select = columns
    return this
  }

  then(resolve, reject) {
    return this._runUpdate().then(resolve, reject)
  }

  async _runUpdate() {
    const result = await QueryBuilder.prototype.update.call(
      this,
      this._updatePayload,
    )
    if (!this._returnSelect) return result
    // re-fetch
    this._select = this._select || '*'
    return this._execFind()
  }
}

class DeleteBuilder extends QueryBuilder {
  then(resolve, reject) {
    return this.delete().then(resolve, reject)
  }
}

export function from(table) {
  const model = MODEL_MAP[table]
  if (!model) {
    throw new Error(`Unknown table/collection: ${table}`)
  }
  return {
    select(columns, opts) {
      const qb = new QueryBuilder(table, model)
      return qb.select(columns, opts)
    },
    insert(payload, opts) {
      return new InsertBuilder(table, model, payload, opts)
    },
    update(payload) {
      return new UpdateBuilder(table, model, payload)
    },
    upsert(payload, opts) {
      const qb = new QueryBuilder(table, model)
      return qb.upsert(payload, opts)
    },
    delete() {
      return new DeleteBuilder(table, model)
    },
  }
}
