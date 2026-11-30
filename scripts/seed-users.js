/**
 * Seed admin / carrier / customer into MongoDB (JWT auth).
 * Usage: node --env-file=.env scripts/seed-users.js
 */
const bcrypt = require('bcryptjs')
const mongoose = require('mongoose')

const URI = process.env.MONGODB_URI || process.env.MONGO_URI

async function nextNumericId(modelName) {
  const counters = mongoose.connection.collection('counters')
  const doc = await counters.findOneAndUpdate(
    { _id: modelName },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after' },
  )
  return doc.seq ?? doc.value?.seq
}

async function upsertUser({
  email,
  password,
  role,
  is_admin,
  is_superadmin,
  first_name,
  carrier,
}) {
  if (!URI) throw new Error('Missing MONGODB_URI or MONGO_URI')
  const normalized = email.trim().toLowerCase()
  const password_hash = await bcrypt.hash(password, 12)
  const profiles = mongoose.connection.collection('profiles')
  const flags = mongoose.connection.collection('account_flags')
  const carriers = mongoose.connection.collection('carrier_profiles')

  const existing = await profiles.findOne({
    email: normalized,
    deletedAt: null,
  })

  if (existing) {
    await profiles.updateOne(
      { _id: existing._id },
      {
        $set: {
          password_hash,
          role,
          is_admin: !!is_admin,
          is_superadmin: !!is_superadmin,
          first_name,
          email_verified_at: new Date(),
          is_active: true,
          must_change_password: false,
        },
      },
    )
    await flags.updateOne(
      { user_id: existing._id, deletedAt: null },
      {
        $set: {
          is_active: true,
          must_change_password: false,
          deactivated_at: null,
          deactivated_reason: null,
          updated_at: new Date(),
        },
        $setOnInsert: {
          numericId: await nextNumericId('account_flags'),
          created_at: new Date(),
          deletedAt: null,
        },
      },
      { upsert: true },
    )
    if (carrier) {
      await carriers.updateOne(
        { _id: existing._id },
        {
          $set: {
            public_name: carrier.public_name,
            application_status: carrier.application_status || 'active',
            wallet_balance: carrier.wallet_balance ?? 100,
            updated_at: new Date(),
          },
          $setOnInsert: {
            numericId: await nextNumericId('carrier_profiles'),
            created_at: new Date(),
            deletedAt: null,
            photos: [],
            timezone: 'Pacific/Auckland',
          },
        },
        { upsert: true },
      )
    }
    console.log('Updated', normalized, String(existing._id))
    return existing._id
  }

  const _id = new mongoose.Types.ObjectId()
  const numericId = await nextNumericId('profiles')
  await profiles.insertOne({
    _id,
    numericId,
    email: normalized,
    password_hash,
    role,
    is_admin: !!is_admin,
    is_superadmin: !!is_superadmin,
    first_name,
    email_verified_at: new Date(),
    token_version: 0,
    is_active: true,
    must_change_password: false,
    created_at: new Date(),
    updated_at: new Date(),
    deletedAt: null,
    deletedBy: null,
    deletedReason: null,
  })
  await flags.insertOne({
    _id: new mongoose.Types.ObjectId(),
    numericId: await nextNumericId('account_flags'),
    user_id: _id,
    is_active: true,
    must_change_password: false,
    deactivated_at: null,
    deactivated_reason: null,
    created_at: new Date(),
    updated_at: new Date(),
    deletedAt: null,
  })
  if (carrier) {
    await carriers.insertOne({
      _id,
      numericId: await nextNumericId('carrier_profiles'),
      public_name: carrier.public_name,
      application_status: carrier.application_status || 'active',
      wallet_balance: carrier.wallet_balance ?? 100,
      photos: [],
      timezone: 'Pacific/Auckland',
      created_at: new Date(),
      updated_at: new Date(),
      deletedAt: null,
    })
  }
  console.log('Created', normalized, String(_id), `#${numericId}`)
  return _id
}

async function main() {
  await mongoose.connect(URI)
  const adminEmail = process.env.ADMIN_EMAIL
  const adminPassword = process.env.ADMIN_PASSWORD
  const carrierEmail = process.env.CARRIER_EMAIL
  const carrierPassword = process.env.CARRIER_PASSWORD

  if (adminEmail && adminPassword) {
    await upsertUser({
      email: adminEmail,
      password: adminPassword,
      role: 'customer',
      is_admin: true,
      is_superadmin: true,
      first_name: 'Admin',
    })
  }

  if (carrierEmail && carrierPassword) {
    await upsertUser({
      email: carrierEmail,
      password: carrierPassword,
      role: 'carrier',
      is_admin: false,
      first_name: 'Carrier',
      carrier: {
        public_name: 'Seed Carrier',
        application_status: 'active',
        wallet_balance: 250,
      },
    })
  }

  await upsertUser({
    email: 'customer@movingeasy.local',
    password: process.env.CUSTOMER_PASSWORD || 'Customer@123',
    role: 'customer',
    is_admin: false,
    first_name: 'Customer',
  })

  await mongoose.disconnect()
  console.log('Seed complete')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
