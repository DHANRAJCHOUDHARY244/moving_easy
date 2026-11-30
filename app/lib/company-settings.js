import { connectMongo } from '@/lib/mongo'
import { CompanySettings } from '@/models/CompanySettings'
import {
  PLATFORM_FEE_RATE as DEFAULT_FEE_RATE,
  MIN_WALLET_TO_QUOTE as DEFAULT_MIN_WALLET,
} from '@/lib/quotes'

export const COMPANY_SETTINGS_ID = 'company'

const DEFAULTS = {
  platform_fee_rate: DEFAULT_FEE_RATE,
  min_wallet_to_quote: DEFAULT_MIN_WALLET,
}

function normalize(doc) {
  const fee = Number(doc?.platform_fee_rate)
  const min = Number(doc?.min_wallet_to_quote)
  return {
    id: COMPANY_SETTINGS_ID,
    platform_fee_rate:
      Number.isFinite(fee) && fee >= 0 && fee <= 1
        ? Math.round(fee * 10000) / 10000
        : DEFAULTS.platform_fee_rate,
    min_wallet_to_quote:
      Number.isFinite(min) && min >= 0
        ? Math.round(min * 100) / 100
        : DEFAULTS.min_wallet_to_quote,
    updated_at: doc?.updated_at ?? null,
    updated_by: doc?.updated_by ? String(doc.updated_by) : null,
  }
}

/** Load platform company settings (creates defaults on first use). */
export async function getCompanySettings() {
  await connectMongo()
  let doc = await CompanySettings.findById(COMPANY_SETTINGS_ID).lean()
  if (!doc) {
    doc = await CompanySettings.findByIdAndUpdate(
      COMPANY_SETTINGS_ID,
      {
        $setOnInsert: {
          _id: COMPANY_SETTINGS_ID,
          ...DEFAULTS,
        },
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
    ).lean()
  }
  return normalize(doc)
}

export async function updateCompanySettings(
  { platform_fee_rate, min_wallet_to_quote },
  { actorId } = {},
) {
  await connectMongo()

  const $set = {}
  if (platform_fee_rate != null) {
    const fee = Number(platform_fee_rate)
    if (!Number.isFinite(fee) || fee < 0 || fee > 1) {
      throw new Error('Platform fee rate must be between 0 and 1 (e.g. 0.18 = 18%)')
    }
    $set.platform_fee_rate = Math.round(fee * 10000) / 10000
  }
  if (min_wallet_to_quote != null) {
    const min = Number(min_wallet_to_quote)
    if (!Number.isFinite(min) || min < 0 || min > 1_000_000) {
      throw new Error('Minimum wallet must be a number ≥ 0')
    }
    $set.min_wallet_to_quote = Math.round(min * 100) / 100
  }
  if (actorId) $set.updated_by = actorId

  if (!Object.keys($set).length) {
    return getCompanySettings()
  }

  const doc = await CompanySettings.findByIdAndUpdate(
    COMPANY_SETTINGS_ID,
    {
      $set,
      $setOnInsert: {
        _id: COMPANY_SETTINGS_ID,
        platform_fee_rate: DEFAULTS.platform_fee_rate,
        min_wallet_to_quote: DEFAULTS.min_wallet_to_quote,
      },
    },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
  ).lean()

  return normalize(doc)
}
