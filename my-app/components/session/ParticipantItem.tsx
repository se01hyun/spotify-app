/**
 * Participant Item Component
 * Feature: 002-session-guest
 */

import { Participant } from '@/lib/session/types'
import { Button } from '@/components/ui/Button'

interface ParticipantItemProps {
  participant: Participant
  isHost?: boolean
  onRemove?: () => void
}

export function ParticipantItem({ participant, isHost, onRemove }: ParticipantItemProps) {
  const isParticipantHost = participant.role === 'host'

  return (
    <div
      className={`
        flex items-center justify-between
        p-3 rounded-lg
        transition-all duration-200
        ${isParticipantHost
          ? 'bg-neon-pink/10 border-2 border-neon-pink/50'
          : 'bg-spotify-dark-gray/30 border border-spotify-gray/20 hover:bg-spotify-dark-gray/50'
        }
      `}
    >
      <div className="flex items-center gap-3">
        {/* Avatar */}
        <div
          className={`
            w-10 h-10 rounded-full
            flex items-center justify-center
            text-white font-bold
            ${isParticipantHost
              ? 'bg-gradient-to-br from-neon-pink to-neon-blue'
              : 'bg-spotify-green'
            }
          `}
        >
          {participant.nickname.charAt(0).toUpperCase()}
        </div>

        {/* Info */}
        <div>
          <div className="flex items-center gap-2">
            <p className="text-spotify-white font-medium">
              {participant.nickname}
            </p>
            {isParticipantHost && (
              <span className="px-2 py-0.5 text-xs font-bold bg-neon-pink/20 text-neon-pink rounded">
                HOST
              </span>
            )}
          </div>
          <p className="text-spotify-gray text-xs">
            {new Date(participant.joined_at).toLocaleTimeString('ko-KR', {
              hour: '2-digit',
              minute: '2-digit'
            })} 참여
          </p>
        </div>
      </div>

      {/* Remove button (only for host, not for other host) */}
      {isHost && onRemove && !isParticipantHost && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onRemove}
          className="text-red-500 hover:bg-red-500/10"
        >
          내보내기
        </Button>
      )}
    </div>
  )
}
