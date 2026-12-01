import { NextResponse } from 'next/server'
import { randomBytes } from 'crypto'
import mongoose from 'mongoose'
import { requireAdminApi } from '@/lib/require-admin'
import { getDb } from '@/lib/db'
import { getProfileByEmail, hashPassword } from '@/lib/auth'
import { upsertAccountFlags } from '@/lib/account-flags'
import { trySendEmail } from '@/lib/email'
import { adminInviteUser } from '@/lib/email-templates'

function tempPassword() {
  return randomBytes(9).toString('base64url').slice(0, 12)
}

export async function POST(req) {
  const gate = await requireAdminApi()
  if (!gate.ok) return gate.response

  try {
    const body = await req.json()
    const email = String(body.email || '')
      .trim()
      .toLowerCase()
    const first_name = String(body.first_name || '').trim() || 'User'
    const last_name = String(body.last_name || '').trim() || null
    const role = body.role === 'carrier' ? 'carrier' : 'customer'
    const is_admin = !!body.is_admin

    if (!email || !email.includes('@')) {
      return NextResponse.json({ error: 'Valid email required' }, { status: 400 })
    }

    const existing = await getProfileByEmail(email)
    if (existing) {
      return NextResponse.json(
        { error: 'A user with this email already exists' },
        { status: 409 },
      )
    }

    const plain = tempPassword()
    const password_hash = await hashPassword(plain)
    const id = new mongoose.Types.ObjectId().toString()
    const db = getDb()

    const { error } = await db.from('profiles').insert({
      id,
      email,
      first_name,
      last_name,
      role,
      is_admin,
      password_hash,
      email_verified_at: new Date().toISOString(),
    })
    if (error) throw error

    await upsertAccountFlags(id, {
      is_active: true,
      must_change_password: true,
    })

    if (role === 'carrier') {
      const publicName = [first_name, last_name].filter(Boolean).join(' ')
      await db.from('carrier_profiles').insert({
        id,
        public_name: publicName,
        application_status: 'pending',
        slug: `${publicName
          .toLowerCase()
          .replace(/[^a-z0-9\s-]/g, '')
          .replace(/\s+/g, '-')
          .slice(0, 40)}-${id.slice(-4)}`,
      })
    }

    await trySendEmail(
      {
        to: email,
        ...adminInviteUser({
          name: first_name,
          email,
          tempPassword: plain,
          role: is_admin ? 'staff' : role,
        }),
      },
      'admin/invite',
    )

    return NextResponse.json({
      success: true,
      id,
      email,
      // Only returned once for admin confirmation UI
      tempPassword: plain,
    })
  } catch (err) {
    console.error('[admin/members/create]', err)
    return NextResponse.json({ error: err.message || 'Internal error' }, { status: 500 })
  }
}
