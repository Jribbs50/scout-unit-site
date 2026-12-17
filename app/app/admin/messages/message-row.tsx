import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Mail, Phone, User, Calendar } from 'lucide-react'
import { formatDate } from '@/lib/utils'
import { RespondButton } from './respond-button'
import { DeleteMessageButton } from './delete-message-button'

interface MessageRowProps {
  unitName: string
  message: {
    id: string
    name: string
    email: string
    phone: string | null
    scoutName: string | null
    scoutAge: string | null
    message: string
    responded: boolean
    respondedAt: Date | null
    createdAt: Date
  }
}

export function MessageRow({ message, unitName }: MessageRowProps) {
  return (
    <Card className={message.responded ? 'opacity-75' : 'border-l-4 border-l-scout-600'}>
      <CardContent className="p-6">
        <div className="space-y-4">
          {/* Header with name, status, and actions */}
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 mb-2">
                <h3 className="text-lg font-semibold text-neutral-900">{message.name}</h3>
                {!message.responded && (
                  <Badge variant="danger" className="shrink-0">
                    New
                  </Badge>
                )}
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-sm text-neutral-600">
                <div className="flex items-center gap-1.5">
                  <Mail className="w-4 h-4" />
                  <a href={`mailto:${message.email}`} className="hover:text-scout-600 underline">
                    {message.email}
                  </a>
                </div>
                {message.phone && (
                  <div className="flex items-center gap-1.5">
                    <Phone className="w-4 h-4" />
                    <a href={`tel:${message.phone}`} className="hover:text-scout-600">
                      {message.phone}
                    </a>
                  </div>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <RespondButton
                messageId={message.id}
                currentlyResponded={message.responded}
                recipientEmail={message.email}
                recipientName={message.name}
                unitName={unitName}
              />
              <DeleteMessageButton messageId={message.id} />
            </div>
          </div>

          {/* Scout Information (if provided) */}
          {(message.scoutName || message.scoutAge) && (
            <div className="flex items-center gap-4 text-sm bg-scout-50 rounded-lg p-3">
              <User className="w-4 h-4 text-scout-600" />
              <div className="flex gap-4">
                {message.scoutName && (
                  <span>
                    <span className="font-medium">Scout:</span> {message.scoutName}
                  </span>
                )}
                {message.scoutAge && (
                  <span>
                    <span className="font-medium">Age:</span> {message.scoutAge}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Message Content */}
          <div className="bg-neutral-50 rounded-lg p-4">
            <p className="text-neutral-800 whitespace-pre-wrap">{message.message}</p>
          </div>

          {/* Footer with timestamp */}
          <div className="flex items-center gap-4 text-xs text-neutral-500">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              <span>Received {formatDate(message.createdAt)}</span>
            </div>
            {message.responded && message.respondedAt && (
              <span>• Responded {formatDate(message.respondedAt)}</span>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
