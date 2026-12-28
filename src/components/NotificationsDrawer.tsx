import React from 'react';
import {
  Bell,
  X,
  CheckCheck,
  Check,
  Trash2,
  Award,
  Trophy,
  Gift,
  Users,
  MessageSquare,
  Flame,
  TrendingUp,
} from 'lucide-react';
import type { AppNotification, FriendshipRecord, NotificationType } from '../types/oryon';
import { UserAvatar } from './BadgeArtwork';

interface NotificationsDrawerProps {
  open: boolean;
  notifications: AppNotification[];
  friendships?: FriendshipRecord[];
  onClose: () => void;
  onMarkRead: (notif: AppNotification) => void;
  onMarkAllRead: () => void;
  onDelete: (notif: AppNotification) => void;
  onAcceptFriendRequest?: (friendship: FriendshipRecord, notifId: string) => void;
  onDeclineFriendRequest?: (friendship: FriendshipRecord, notifId: string) => void;
}

const NOTIF_ICONS: Record<
  NotificationType,
  React.FC<{ className?: string; style?: React.CSSProperties }>
> = {
  badge: Award,
  trophy: Trophy,
  reward: Gift,
  friend_request: Users,
  friend_accepted: Users,
  friend_studying: Users,
  message: MessageSquare,
  encouragement: MessageSquare,
  streak_risk: Flame,
  league_rank: TrendingUp,
};

export const NotificationsDrawer: React.FC<NotificationsDrawerProps> = ({
  open,
  notifications,
  friendships = [],
  onClose,
  onMarkRead,
  onMarkAllRead,
  onDelete,
  onAcceptFriendRequest,
  onDeclineFriendRequest,
}) => {
  if (!open) return null;

  const sorted = [...notifications].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="oryon-surface flex h-full w-full max-w-md flex-col border-l shadow-2xl"
        style={{ borderColor: 'var(--oryon-border)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center justify-between border-b px-5 py-4"
          style={{ borderColor: 'var(--oryon-border)' }}
        >
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4" style={{ color: 'var(--oryon-accent-text)' }} />
            <h2 className="font-display text-base font-bold">Notificações</h2>
          </div>
          <div className="flex items-center gap-2">
            {sorted.some((n) => !n.read) && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                style={{ color: 'var(--oryon-accent-text)' }}
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Marcar lidas
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1 opacity-70 hover:opacity-100 cursor-pointer"
              aria-label="Fechar notificações"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {sorted.length === 0 ? (
            <div className="py-16 text-center text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
              Sem notificações neste momento.
            </div>
          ) : (
            sorted.map((n) => {
              const Icon = NOTIF_ICONS[n.type] || Bell;
              const isFriendReq = n.type === 'friend_request';
              const isSocialAvatar =
                Boolean(n.senderName) &&
                (isFriendReq || n.type === 'friend_accepted' || n.type === 'encouragement' || n.type === 'message');
              const linkedFriendship = isFriendReq
                ? friendships.find((f) =>
                    n.friendshipId
                      ? f.id === n.friendshipId
                      : n.senderId
                        ? f.requesterId === n.senderId
                        : false
                  )
                : undefined;

              return (
                <div
                  key={`${n.remote ? 'r' : 'l'}_${n.id}`}
                  className="rounded-2xl border p-3.5 flex items-start gap-3 transition-colors"
                  style={{
                    borderColor: n.read
                      ? 'var(--oryon-border)'
                      : 'color-mix(in srgb, var(--oryon-accent) 45%, transparent)',
                    backgroundColor: n.read
                      ? 'transparent'
                      : 'color-mix(in srgb, var(--oryon-accent) 8%, transparent)',
                  }}
                >
                  {isSocialAvatar ? (
                    <UserAvatar
                      name={n.senderName || 'Estudante'}
                      avatarId={n.senderAvatarId}
                      size="sm"
                    />
                  ) : (
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                      style={{
                        backgroundColor: 'color-mix(in srgb, var(--oryon-accent) 16%, transparent)',
                        color: 'var(--oryon-accent-text)',
                      }}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                  )}

                  <div className="flex-1 min-w-0 space-y-2">
                    <button
                      type="button"
                      onClick={() => onMarkRead(n)}
                      className="w-full text-left cursor-pointer"
                    >
                      <div className="text-xs font-bold leading-snug">{n.title}</div>
                      {n.senderUsername && (
                        <div
                          className="text-[11px] font-semibold mt-0.5"
                          style={{ color: 'var(--oryon-accent-text)' }}
                        >
                          @{n.senderUsername}
                        </div>
                      )}
                      <p
                        className="text-xs mt-0.5 leading-relaxed"
                        style={{ color: 'var(--oryon-text-muted)' }}
                      >
                        {n.body}
                      </p>
                      <div
                        className="text-[10px] mt-1 font-mono-num"
                        style={{ color: 'var(--oryon-text-muted)' }}
                      >
                        {new Date(n.createdAt).toLocaleString('pt-PT')}
                      </div>
                    </button>

                    {isFriendReq && linkedFriendship && (
                      <div className="flex items-center gap-2 pt-0.5">
                        {linkedFriendship.status === 'pending' &&
                        onAcceptFriendRequest &&
                        onDeclineFriendRequest ? (
                          <>
                            <button
                              type="button"
                              onClick={() => onAcceptFriendRequest(linkedFriendship, n.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer"
                            >
                              <Check className="h-3 w-3" />
                              Aceitar
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeclineFriendRequest(linkedFriendship, n.id)}
                              className="rounded-lg border px-2.5 py-1 text-[11px] font-medium cursor-pointer"
                              style={{ borderColor: 'var(--oryon-border)' }}
                            >
                              Recusar
                            </button>
                          </>
                        ) : linkedFriendship.status === 'accepted' ? (
                          <span className="text-[11px] font-semibold text-emerald-500">
                            Aceite
                          </span>
                        ) : linkedFriendship.status === 'declined' ? (
                          <span
                            className="text-[11px] font-medium"
                            style={{ color: 'var(--oryon-text-muted)' }}
                          >
                            Recusado
                          </span>
                        ) : null}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onDelete(n)}
                    className="p-1 opacity-50 hover:opacity-100 hover:text-red-400 cursor-pointer shrink-0"
                    aria-label="Apagar notificação"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
