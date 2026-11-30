import nodemailer from 'nodemailer'
import { Resend } from 'resend'

const FROM =
  process.env.SMTP_FROM || 'Moving Easy <support@movingeasy.co.nz>'

let resendClient = null

function getResend() {
  const key = process.env.RESEND_API_KEY
  if (!key) return null
  if (!resendClient) resendClient = new Resend(key)
  return resendClient
}

function getTransporter() {
  // Hostinger: smtp.hostinger.com:465 SSL (alt: 587 STARTTLS)
  const host = process.env.SMTP_HOST || 'smtp.hostinger.com'
  const port = Number(process.env.SMTP_PORT || 465)
  const user = process.env.SMTP_USER
  const pass = String(process.env.SMTP_PASS || '').replace(/^"|"$/g, '')
  if (!user || !pass) {
    throw new Error('SMTP_USER and SMTP_PASS must be set')
  }
  const secure =
    process.env.SMTP_SECURE === 'true' ||
    process.env.SMTP_SECURE === '1' ||
    port === 465
  return nodemailer.createTransport({
    host,
    port,
    secure,
    requireTLS: !secure && port === 587,
    auth: { user, pass },
  })
}

async function sendViaResend({ to, subject, html }) {
  const resend = getResend()
  const { data, error } = await resend.emails.send({
    from: FROM,
    to: Array.isArray(to) ? to : [to],
    subject,
    html,
  })
  if (error) {
    throw new Error(error.message || 'Resend send failed')
  }
  return data
}

async function sendViaSmtp({ to, subject, html }) {
  const transporter = getTransporter()
  return transporter.sendMail({
    from: FROM,
    to,
    subject,
    html,
  })
}

export async function sendEmail({ to, subject, html }) {
  // Prefer Resend when configured — Office365 often has SMTP AUTH disabled
  if (getResend()) {
    return sendViaResend({ to, subject, html })
  }
  return sendViaSmtp({ to, subject, html })
}

export async function sendEmailBatch(messages) {
  for (const message of messages) {
    await sendEmail(message)
  }
}

export async function trySendEmail(message, tag) {
  try {
    await sendEmail(message)
  } catch (err) {
    console.error(`[${tag}] Email failed:`, err.message)
  }
}
