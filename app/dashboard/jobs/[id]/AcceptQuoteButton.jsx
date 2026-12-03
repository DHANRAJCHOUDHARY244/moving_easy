'use client'
import { useAcceptQuoteMutation } from '@/lib/api/hooks'
import { toast } from 'sonner'

export default function AcceptQuoteButton({ quoteId, jobId, variant = 'default' }) {
  const acceptQuote = useAcceptQuoteMutation()

  const accept = async () => {
    try {
      const data = await acceptQuote.mutateAsync({ quoteId, jobId })
      if (data?.error) {
        toast.error(data.error, { duration: 7000 })
        return
      }
      if (data.chatCreated === false) {
        toast.error('Booking confirmed, but chat could not be created. Please try again later.')
      }
    } catch (e) {
      toast.error(e.message || 'Could not accept quote', { duration: 7000 })
    }
  }

  const className =
    variant === 'primary'
      ? 'w-full bg-red-500 hover:bg-red-600 text-white text-base font-bold py-4 rounded-xl disabled:opacity-50 transition-colors'
      : 'bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2 rounded-lg disabled:opacity-50 transition-colors'

  return (
    <button onClick={accept} disabled={acceptQuote.isPending} className={className}>
      {acceptQuote.isPending ? 'Booking…' : variant === 'primary' ? 'Accept' : 'Accept this quote'}
    </button>
  )
}
