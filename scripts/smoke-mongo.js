/**
 * Quick smoke test for Mongo query layer + wallet RPC.
 * Usage: node --env-file=.env scripts/smoke-mongo.js
 */
const { pathToFileURL } = require('url')
const path = require('path')

async function main() {
  // Register ts/js path aliases via jiti
  const jiti = require('jiti')(__filename, {
    alias: { '@': path.join(__dirname, '..', 'app') },
  })
  const { connectMongo } = jiti('../app/lib/mongo.js')
  const { getDb } = jiti('../app/lib/db.js')

  await connectMongo()
  const db = getDb()

  const { data: profile, error } = await db
    .from('profiles')
    .select('id, email, role, is_admin, numericId')
    .eq('email', 'choudharydhanraj239@gmail.com')
    .maybeSingle()
  console.log('profile', profile, error)

  const { data: carrier } = await db
    .from('profiles')
    .select('id')
    .eq('email', 'choudharydhanraj239+carrier@gmail.com')
    .maybeSingle()

  const intent = `pi_smoke_${Date.now()}`
  const { data: credited, error: e2 } = await db.rpc('credit_wallet_topup', {
    p_carrier_id: carrier.id,
    p_amount: 10,
    p_payment_intent: intent,
  })
  console.log('topup', credited, e2)

  const { data: again } = await db.rpc('credit_wallet_topup', {
    p_carrier_id: carrier.id,
    p_amount: 10,
    p_payment_intent: intent,
  })
  console.log('topup idempotent (expect false)', again)

  const { data: cp } = await db
    .from('carrier_profiles')
    .select('wallet_balance')
    .eq('id', carrier.id)
    .maybeSingle()
  console.log('wallet_balance', cp?.wallet_balance)

  const { data: audits } = await db
    .from('audit_logs')
    .select('action, entity, numericId')
    .order('created_at', { ascending: false })
    .limit(5)
  console.log(
    'audits',
    (audits || []).map((a) => `${a.numericId}:${a.action}:${a.entity}`),
  )

  // soft delete + restore smoke on a notification
  const { data: n } = await db
    .from('notifications')
    .insert({
      user_id: profile.id,
      type: 'new_quote',
      title: 'Smoke',
      content: 'test',
    })
    .select()
    .single()
  await db.from('notifications').delete().eq('id', n.id)
  const { data: gone } = await db
    .from('notifications')
    .select('id')
    .eq('id', n.id)
    .maybeSingle()
  console.log('soft-deleted hidden', gone === null)

  console.log('smoke ok')
  process.exit(0)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
