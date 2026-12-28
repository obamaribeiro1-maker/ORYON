import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Users,
  Search,
  UserPlus,
  UserCheck,
  UserMinus,
  MessageSquare,
  Send,
  ShieldBan,
  Flag,
  Flame,
  Zap,
  Sparkles,
  X,
  Check,
  LogIn,
  Lock,
  Globe,
  Calendar,
  Trophy,
  Award,
  Clock,
  Inbox,
} from 'lucide-react';
import type {
  ChatMessageRecord,
  FriendshipRecord,
  PublicLearnerProfile,
  UserProfile,
} from '../types/oryon';
import { useFirebase } from '../contexts/FirebaseContext';
import { getSortedPairId } from '../lib/firebase';
import { findLanguageByVariant } from '../data/languages';
import { UserAvatar } from './BadgeArtwork';

interface FriendsPageProps {
  profile: UserProfile;
  buttonStyle: 'solid' | 'gradient';
  completedLessonsCount: number;
}

const ENCOURAGEMENTS = [
  'Boa continuação! Continua a estudar hoje.',
  'Excelente ritmo na tua aprendizagem!',
  'Orgulho na tua ofensiva — mantém a chama acesa!',
  'Mais uma lição hoje? Tu consegues!',
];

type FriendsTab = 'friends' | 'requests' | 'search' | 'messages' | 'blocked';

function formatJoinedDate(raw?: string): string | null {
  if (!raw) return null;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString('pt-PT', { month: 'long', year: 'numeric' });
}

export const FriendsPage: React.FC<FriendsPageProps> = ({
  profile,
  buttonStyle,
  completedLessonsCount,
}) => {
  const {
    user,
    signingIn,
    authError,
    signInWithGoogle,
    searchLearners,
    fetchFriendProfiles,
    friendships,
    conversations,
    blockedUids,
    sendFriendRequest,
    respondFriendRequest,
    removeFriendship,
    ensureConversation,
    sendChatMessage,
    markConversationRead,
    blockUser,
    unblockUser,
    reportMessage,
    reportUser,
    subscribeMessages,
  } = useFirebase();

  const [tab, setTab] = useState<FriendsTab>('friends');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<PublicLearnerProfile[]>([]);
  const [searching, setSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [friendProfiles, setFriendProfiles] = useState<Record<string, PublicLearnerProfile>>({});
  const [selectedFriend, setSelectedFriend] = useState<PublicLearnerProfile | null>(null);

  // Active Chat
  const [activeChatFriendUid, setActiveChatFriendUid] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageRecord[]>([]);
  const [draftMsg, setDraftMsg] = useState('');
  const [sending, setSending] = useState(false);
  const [reportTarget, setReportTarget] = useState<ChatMessageRecord | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [reportUserTarget, setReportUserTarget] = useState<PublicLearnerProfile | null>(null);
  const [reportUserReason, setReportUserReason] = useState('');
  const [statusBanner, setStatusBanner] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const myUid = user?.uid ?? '';
  const senderName = profile.name || user?.displayName || 'Estudante';
  const senderMeta = useMemo(
    () => ({
      senderUsername: profile.username,
      senderAvatarId: profile.avatarId,
    }),
    [profile.username, profile.avatarId]
  );

  const acceptedFriendships = useMemo(
    () => friendships.filter((f) => f.status === 'accepted'),
    [friendships]
  );
  const incomingRequests = useMemo(
    () => friendships.filter((f) => f.status === 'pending' && f.requesterId !== myUid),
    [friendships, myUid]
  );
  const outgoingRequests = useMemo(
    () => friendships.filter((f) => f.status === 'pending' && f.requesterId === myUid),
    [friendships, myUid]
  );

  const knownOtherUids = useMemo(() => {
    const set = new Set<string>();
    friendships.forEach((f) => set.add(f.userA === myUid ? f.userB : f.userA));
    blockedUids.forEach((b) => set.add(b));
    return Array.from(set);
  }, [friendships, blockedUids, myUid]);

  useEffect(() => {
    if (!user || knownOtherUids.length === 0) return;
    let active = true;
    fetchFriendProfiles(knownOtherUids).then((map) => {
      if (active) setFriendProfiles((prev) => ({ ...prev, ...map }));
    });
    return () => {
      active = false;
    };
  }, [user, knownOtherUids, fetchFriendProfiles]);

  // Subscribe to real-time messages for active conversation
  const activeConvId =
    activeChatFriendUid && myUid ? getSortedPairId(myUid, activeChatFriendUid) : null;

  useEffect(() => {
    if (!activeConvId || !user) {
      setMessages([]);
      return;
    }
    const unsub = subscribeMessages(activeConvId, (list) => {
      setMessages(list);
    });
    const conv = conversations.find((c) => c.id === activeConvId);
    if (conv) {
      markConversationRead(conv.id, conv.userA);
    }
    return unsub;
  }, [activeConvId, user, subscribeMessages, conversations, markConversationRead]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const showNotice = (text: string, tone: 'ok' | 'err' = 'ok') => {
    setStatusBanner({ text, tone });
    window.setTimeout(() => setStatusBanner(null), 3800);
  };

  const handleSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!user) return;
    setSearching(true);
    setHasSearched(true);
    try {
      const results = await searchLearners(searchQuery);
      setSearchResults(results);
    } catch {
      showNotice('Não foi possível concluir a pesquisa neste momento.', 'err');
    } finally {
      setSearching(false);
    }
  };

  const handleSendFriendRequest = async (learner: PublicLearnerProfile) => {
    const res = await sendFriendRequest(learner.uid, senderName, senderMeta);
    if (res.ok) {
      showNotice(`Pedido enviado para ${learner.displayName}!`);
    } else {
      showNotice(res.error || 'Não foi possível enviar o pedido de amizade.', 'err');
    }
  };

  const handleRespondRequest = async (req: FriendshipRecord, accept: boolean) => {
    try {
      await respondFriendRequest(req, accept, senderName, senderMeta);
      showNotice(accept ? 'Pedido de amizade aceite!' : 'Pedido recusado.');
    } catch {
      showNotice('Não foi possível responder ao pedido neste momento.', 'err');
    }
  };

  const openChatWith = async (friendUid: string) => {
    setActiveChatFriendUid(friendUid);
    setSelectedFriend(null);
    setTab('messages');
    try {
      await ensureConversation(friendUid);
    } catch {
      // handled silently if offline
    }
  };

  const handleSendMessage = async (
    textOverride?: string,
    kind: 'text' | 'encouragement' = 'text'
  ) => {
    const text = (textOverride ?? draftMsg).trim();
    if (!text || !activeChatFriendUid || sending) return;
    setSending(true);
    try {
      await sendChatMessage({
        friendUid: activeChatFriendUid,
        text,
        kind,
        senderName,
      });
      if (!textOverride) setDraftMsg('');
      if (kind === 'encouragement') showNotice('Incentivo enviado!');
    } catch {
      showNotice('Não foi possível enviar a mensagem. Verifica se o utilizador está bloqueado.', 'err');
    } finally {
      setSending(false);
    }
  };

  const handleSubmitReport = async () => {
    if (!reportTarget || !activeConvId || !reportReason.trim()) return;
    try {
      await reportMessage({
        reportedUserId: reportTarget.senderId,
        conversationId: activeConvId,
        messageId: reportTarget.id,
        messagePreview: reportTarget.text,
        reason: reportReason.trim(),
      });
      setReportTarget(null);
      setReportReason('');
      showNotice('Denúncia registada com segurança. Obrigado por manter o ORYON respeitoso.');
    } catch {
      showNotice('Não foi possível registar a denúncia neste momento.', 'err');
    }
  };

  const handleSubmitUserReport = async () => {
    if (!reportUserTarget || !reportUserReason.trim()) return;
    try {
      await reportUser({
        reportedUserId: reportUserTarget.uid,
        reason: reportUserReason.trim(),
      });
      setReportUserTarget(null);
      setReportUserReason('');
      showNotice('Denúncia de conta registada com segurança.');
    } catch {
      showNotice('Não foi possível registar a denúncia de conta neste momento.', 'err');
    }
  };

  const handleToggleBlock = async (targetUid: string) => {
    const isBlocked = blockedUids.includes(targetUid);
    try {
      if (isBlocked) {
        await unblockUser(targetUid);
        showNotice('Utilizador desbloqueado.');
      } else {
        await blockUser(targetUid);
        showNotice('Utilizador bloqueado.');
      }
    } catch {
      showNotice('Não foi possível atualizar o estado de bloqueio.', 'err');
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8 pb-24 lg:pb-10">
        <div className="oryon-surface rounded-3xl border p-8 sm:p-10 text-center space-y-5">
          <div
            className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--oryon-accent) 16%, transparent)',
              color: 'var(--oryon-accent-text)',
            }}
          >
            <Users className="h-8 w-8" />
          </div>
          <div className="space-y-2 max-w-md mx-auto">
            <h1 className="font-display text-2xl font-bold">Amigos e mensagens reais</h1>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--oryon-text-muted)' }}>
              O ORYON não utiliza perfis fictícios. Inicia sessão com Google para procurar outros
              estudantes reais por @username ou nome, enviar pedidos de amizade, trocar mensagens em
              tempo real e sincronizar a tua conta entre dispositivos.
            </p>
          </div>
          {authError && <p className="text-xs text-red-400 max-w-sm mx-auto">{authError}</p>}
          <button
            type="button"
            disabled={signingIn}
            onClick={signInWithGoogle}
            data-style={buttonStyle}
            className="oryon-btn-primary inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold cursor-pointer disabled:opacity-50"
          >
            <LogIn className="h-4 w-4" />
            {signingIn ? 'A iniciar sessão...' : 'Entrar com Google'}
          </button>
        </div>
      </div>
    );
  }

  const getUnreadForFriend = (friendUid: string) => {
    const cid = getSortedPairId(myUid, friendUid);
    const conv = conversations.find((c) => c.id === cid);
    if (!conv) return 0;
    return conv.userA === myUid ? conv.unreadForUserA : conv.unreadForUserB;
  };

  const activeFriendProfile = activeChatFriendUid ? friendProfiles[activeChatFriendUid] : null;
  const activeFriendBlocked = activeChatFriendUid
    ? blockedUids.includes(activeChatFriendUid)
    : false;

  const selectedRel = selectedFriend
    ? friendships.find((f) => f.id === getSortedPairId(myUid, selectedFriend.uid))
    : undefined;
  const selectedIsBlocked = selectedFriend ? blockedUids.includes(selectedFriend.uid) : false;

  const totalPendingRequests = incomingRequests.length + outgoingRequests.length;

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8 pb-24 lg:pb-10 space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--oryon-accent-text)' }}>
            <Users className="h-4 w-4" />
            Comunidade real
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">Amigos</h1>
          <p className="text-sm" style={{ color: 'var(--oryon-text-muted)' }}>
            Procura estudantes por @username ou nome, gere pedidos de amizade e conversa em tempo real.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {([
            { id: 'friends', label: `Amigos (${acceptedFriendships.length})` },
            {
              id: 'requests',
              label: `Pedidos (${totalPendingRequests})`,
              badge: incomingRequests.length,
            },
            { id: 'search', label: 'Procurar' },
            { id: 'messages', label: 'Mensagens' },
            { id: 'blocked', label: `Bloqueados (${blockedUids.length})` },
          ] as { id: FriendsTab; label: string; badge?: number }[]).map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className="relative inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap"
                style={{
                  borderColor: active ? 'var(--oryon-accent)' : 'var(--oryon-border)',
                  backgroundColor: active
                    ? 'color-mix(in srgb, var(--oryon-accent) 16%, transparent)'
                    : 'transparent',
                  color: active ? 'var(--oryon-accent)' : 'var(--oryon-text-muted)',
                }}
              >
                {t.label}
                {t.badge && t.badge > 0 ? (
                  <span className="rounded-full bg-red-500 px-1.5 py-0.5 font-mono-num text-[10px] leading-none text-white">
                    {t.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </header>

      {statusBanner && (
        <div
          className={`rounded-xl border px-4 py-2.5 text-xs font-medium ${
            statusBanner.tone === 'err'
              ? 'border-red-500/40 bg-red-500/10 text-red-400'
              : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-500'
          }`}
        >
          {statusBanner.text}
        </div>
      )}

      {/* Quick incoming banner inside Friends tab */}
      {incomingRequests.length > 0 && tab === 'friends' && (
        <section className="oryon-surface rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs font-semibold">
            <Inbox className="h-4 w-4" style={{ color: 'var(--oryon-accent-text)' }} />
            <span>
              Tens {incomingRequests.length}{' '}
              {incomingRequests.length === 1
                ? 'pedido de amizade por responder.'
                : 'pedidos de amizade por responder.'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setTab('requests')}
            data-style={buttonStyle}
            className="oryon-btn-primary rounded-xl px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
          >
            Ver pedidos
          </button>
        </section>
      )}

      {/* TAB: FRIENDS LIST */}
      {tab === 'friends' && (
        <div className="space-y-4">
          {acceptedFriendships.length === 0 ? (
            <div className="oryon-surface rounded-2xl border p-10 text-center space-y-3">
              <p className="text-sm font-semibold">Ainda não tens amigos adicionados.</p>
              <p className="text-xs max-w-sm mx-auto" style={{ color: 'var(--oryon-text-muted)' }}>
                Utiliza o separador &ldquo;Procurar&rdquo; para encontrar outros estudantes reais
                pelo @username ou nome e enviar um pedido de amizade.
              </p>
              <button
                type="button"
                onClick={() => {
                  setTab('search');
                  handleSearch();
                }}
                data-style={buttonStyle}
                className="oryon-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold cursor-pointer"
              >
                <Search className="h-3.5 w-3.5" />
                Procurar utilizadores
              </button>
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {acceptedFriendships.map((f) => {
                const friendUid = f.userA === myUid ? f.userB : f.userA;
                const fp = friendProfiles[friendUid];
                const unread = getUnreadForFriend(friendUid);
                return (
                  <div
                    key={f.id}
                    className="oryon-surface rounded-2xl border p-5 flex flex-col gap-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => fp && setSelectedFriend(fp)}
                        className="flex items-center gap-3 text-left min-w-0 cursor-pointer"
                      >
                        <UserAvatar
                          name={fp?.displayName || 'Estudante'}
                          avatarId={fp?.avatarId}
                          frameId={fp?.frameId}
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-bold truncate">
                            {fp?.displayName || 'Estudante ORYON'}
                          </div>
                          {fp?.username && (
                            <div className="text-[11px] font-medium truncate" style={{ color: 'var(--oryon-accent-text)' }}>
                              @{fp.username}
                            </div>
                          )}
                          <div
                            className="text-xs flex items-center gap-2.5 mt-0.5"
                            style={{ color: 'var(--oryon-text-muted)' }}
                          >
                            {fp?.showXp !== false && (
                              <span className="inline-flex items-center gap-1 font-mono-num">
                                <Zap className="h-3 w-3" style={{ color: 'var(--oryon-accent-text)' }} />
                                {fp?.totalXp ?? 0} XP
                              </span>
                            )}
                            {fp?.showStreak !== false && (
                              <span className="inline-flex items-center gap-1 font-mono-num">
                                <Flame className="h-3 w-3 text-amber-500" />
                                {fp?.streakDays ?? 0}d
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          removeFriendship(f.id).then(() => showNotice('Amigo removido.'))
                        }
                        className="rounded-lg p-1.5 opacity-60 hover:opacity-100 hover:bg-red-500/10 hover:text-red-400 cursor-pointer"
                        title="Remover amigo"
                        aria-label="Remover amigo"
                      >
                        <UserMinus className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openChatWith(friendUid)}
                        data-style={buttonStyle}
                        className="oryon-btn-primary relative inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold cursor-pointer"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        Mensagens
                        {unread > 0 && (
                          <span className="ml-1 rounded-full bg-red-500 px-1.5 py-0.5 font-mono-num text-[10px] text-white">
                            {unread}
                          </span>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const msg =
                            ENCOURAGEMENTS[Math.floor(Math.random() * ENCOURAGEMENTS.length)];
                          openChatWith(friendUid).then(() =>
                            sendChatMessage({
                              friendUid,
                              text: msg,
                              kind: 'encouragement',
                              senderName,
                            }).then(() => showNotice('Incentivo enviado!'))
                          );
                        }}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                        style={{ borderColor: 'var(--oryon-border)' }}
                      >
                        <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                        Incentivar
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB: FRIEND REQUESTS */}
      {tab === 'requests' && (
        <div className="space-y-5">
          <section className="oryon-surface rounded-2xl border p-5 space-y-3">
            <h2 className="font-display text-sm font-bold">
              Pedidos recebidos ({incomingRequests.length})
            </h2>
            {incomingRequests.length === 0 ? (
              <p className="text-xs py-4" style={{ color: 'var(--oryon-text-muted)' }}>
                Não tens pedidos de amizade recebidos neste momento.
              </p>
            ) : (
              <div className="space-y-2.5">
                {incomingRequests.map((req: FriendshipRecord) => {
                  const other = friendProfiles[req.requesterId];
                  return (
                    <div
                      key={req.id}
                      className="oryon-surface-elevated rounded-xl border p-3.5 flex flex-wrap items-center justify-between gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => other && setSelectedFriend(other)}
                        className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                      >
                        <UserAvatar
                          name={other?.displayName || 'Estudante'}
                          avatarId={other?.avatarId}
                          frameId={other?.frameId}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold truncate">
                            {other?.displayName || 'Estudante ORYON'}
                          </div>
                          <div className="text-xs truncate" style={{ color: 'var(--oryon-text-muted)' }}>
                            {other?.username ? `@${other.username} · ` : ''}
                            Liga {other?.leagueTier || 'Bronze'}
                          </div>
                        </div>
                      </button>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleRespondRequest(req, true)}
                          className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Aceitar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRespondRequest(req, false)}
                          className="rounded-xl border px-3 py-1.5 text-xs font-medium cursor-pointer"
                          style={{ borderColor: 'var(--oryon-border)' }}
                        >
                          Recusar
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="oryon-surface rounded-2xl border p-5 space-y-3">
            <h2 className="font-display text-sm font-bold">
              Pedidos enviados ({outgoingRequests.length})
            </h2>
            {outgoingRequests.length === 0 ? (
              <p className="text-xs py-4" style={{ color: 'var(--oryon-text-muted)' }}>
                Não tens pedidos enviados a aguardar resposta.
              </p>
            ) : (
              <div className="space-y-2.5">
                {outgoingRequests.map((req) => {
                  const otherUid = req.userA === myUid ? req.userB : req.userA;
                  const other = friendProfiles[otherUid];
                  return (
                    <div
                      key={req.id}
                      className="oryon-surface-elevated rounded-xl border p-3.5 flex flex-wrap items-center justify-between gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => other && setSelectedFriend(other)}
                        className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                      >
                        <UserAvatar
                          name={other?.displayName || 'Estudante'}
                          avatarId={other?.avatarId}
                          frameId={other?.frameId}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold truncate">
                            {other?.displayName || 'Estudante ORYON'}
                          </div>
                          <div
                            className="text-xs flex items-center gap-1.5"
                            style={{ color: 'var(--oryon-text-muted)' }}
                          >
                            {other?.username ? `@${other.username} · ` : ''}
                            <Clock className="h-3 w-3" />
                            Pedido enviado
                          </div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          removeFriendship(req.id).then(() => showNotice('Pedido cancelado.'))
                        }
                        className="rounded-xl border border-red-500/30 px-3 py-1.5 text-xs font-medium text-red-400 hover:bg-red-500/10 cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB: SEARCH LEARNERS */}
      {tab === 'search' && (
        <div className="space-y-4">
          <form onSubmit={handleSearch} className="flex items-center gap-2.5">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 opacity-50" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Procurar por @username ou nome..."
                className="oryon-surface-elevated w-full rounded-xl border py-2.5 pl-10 pr-4 text-sm outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={searching}
              data-style={buttonStyle}
              className="oryon-btn-primary rounded-xl px-5 py-2.5 text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {searching ? 'A procurar...' : 'Procurar'}
            </button>
          </form>

          {searchResults.length === 0 ? (
            <div
              className="oryon-surface rounded-2xl border p-8 text-center text-xs"
              style={{ color: 'var(--oryon-text-muted)' }}
            >
              {searching
                ? 'A procurar estudantes reais...'
                : hasSearched
                  ? 'Nenhum utilizador público encontrado com essa pesquisa. Garante que o teu perfil está público em Definições.'
                  : 'Escreve um @username ou nome (ou clica em Procurar para listar estudantes públicos).'}
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {searchResults.map((learner) => {
                const pairId = getSortedPairId(myUid, learner.uid);
                const rel = friendships.find((f) => f.id === pairId);
                const isBlocked = blockedUids.includes(learner.uid);
                const isIncoming = rel?.status === 'pending' && rel.requesterId !== myUid;
                const isOutgoing = rel?.status === 'pending' && rel.requesterId === myUid;

                return (
                  <div
                    key={learner.uid}
                    className="oryon-surface rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedFriend(learner)}
                      className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <UserAvatar
                        name={learner.displayName}
                        avatarId={learner.avatarId}
                        frameId={learner.frameId}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-bold truncate">{learner.displayName}</div>
                        {learner.username && (
                          <div
                            className="text-[11px] font-medium truncate"
                            style={{ color: 'var(--oryon-accent-text)' }}
                          >
                            @{learner.username}
                          </div>
                        )}
                        <div className="text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
                          Liga {learner.leagueTier}
                          {learner.showXp !== false ? ` · ${learner.totalXp} XP` : ''}
                        </div>
                      </div>
                    </button>

                    {isBlocked ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-red-400 shrink-0">
                        <ShieldBan className="h-3.5 w-3.5" />
                        Bloqueado
                      </span>
                    ) : rel?.status === 'accepted' ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-500 shrink-0">
                        <UserCheck className="h-4 w-4" />
                        Amigo
                      </span>
                    ) : isIncoming && rel ? (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleRespondRequest(rel, true)}
                          className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-semibold text-white cursor-pointer"
                        >
                          Aceitar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRespondRequest(rel, false)}
                          className="rounded-lg border px-2.5 py-1.5 text-[11px] font-medium cursor-pointer"
                          style={{ borderColor: 'var(--oryon-border)' }}
                        >
                          Recusar
                        </button>
                      </div>
                    ) : isOutgoing && rel ? (
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className="text-[11px] font-medium"
                          style={{ color: 'var(--oryon-text-muted)' }}
                        >
                          Pedido enviado
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            removeFriendship(rel.id).then(() => showNotice('Pedido cancelado.'))
                          }
                          className="text-[11px] text-red-400 hover:underline cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : rel?.status === 'declined' ? (
                      <span
                        className="text-xs font-medium shrink-0 opacity-70"
                        style={{ color: 'var(--oryon-text-muted)' }}
                      >
                        Recusado
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSendFriendRequest(learner)}
                        data-style={buttonStyle}
                        className="oryon-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold shrink-0 cursor-pointer"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        Adicionar
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB: DIRECT MESSAGES */}
      {tab === 'messages' && (
        <div className="oryon-surface rounded-2xl border overflow-hidden grid md:grid-cols-[260px_1fr] min-h-[460px]">
          <div
            className="border-b md:border-b-0 md:border-r p-3 space-y-1.5"
            style={{ borderColor: 'var(--oryon-border)' }}
          >
            <div className="px-2 py-1 text-xs font-semibold" style={{ color: 'var(--oryon-text-muted)' }}>
              Conversas
            </div>
            {acceptedFriendships.length === 0 ? (
              <p className="px-2 py-4 text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
                Adiciona amigos para iniciar conversas privadas.
              </p>
            ) : (
              acceptedFriendships.map((f) => {
                const friendUid = f.userA === myUid ? f.userB : f.userA;
                const fp = friendProfiles[friendUid];
                const unread = getUnreadForFriend(friendUid);
                const selected = activeChatFriendUid === friendUid;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => openChatWith(friendUid)}
                    className="flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium cursor-pointer"
                    style={{
                      backgroundColor: selected
                        ? 'color-mix(in srgb, var(--oryon-accent) 16%, transparent)'
                        : 'transparent',
                    }}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <UserAvatar
                        name={fp?.displayName || 'Estudante'}
                        avatarId={fp?.avatarId}
                        frameId={fp?.frameId}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="truncate font-semibold">
                          {fp?.displayName || 'Estudante'}
                        </div>
                        {fp?.username && (
                          <div className="truncate text-[10px]" style={{ color: 'var(--oryon-text-muted)' }}>
                            @{fp.username}
                          </div>
                        )}
                      </div>
                    </div>
                    {unread > 0 && (
                      <span className="rounded-full bg-red-500 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-white">
                        {unread}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>

          <div className="flex flex-col min-h-[420px]">
            {!activeChatFriendUid ? (
              <div
                className="flex-1 flex items-center justify-center p-6 text-xs"
                style={{ color: 'var(--oryon-text-muted)' }}
              >
                Seleciona um amigo para ver o histórico de mensagens.
              </div>
            ) : (
              <>
                <div
                  className="flex items-center justify-between gap-3 border-b px-4 py-3"
                  style={{ borderColor: 'var(--oryon-border)' }}
                >
                  <button
                    type="button"
                    onClick={() => activeFriendProfile && setSelectedFriend(activeFriendProfile)}
                    className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                  >
                    <UserAvatar
                      name={activeFriendProfile?.displayName || 'Estudante'}
                      avatarId={activeFriendProfile?.avatarId}
                      frameId={activeFriendProfile?.frameId}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-bold truncate">
                        {activeFriendProfile?.displayName || 'Estudante ORYON'}
                      </div>
                      {activeFriendProfile?.username && (
                        <div className="text-[11px] truncate" style={{ color: 'var(--oryon-accent-text)' }}>
                          @{activeFriendProfile.username}
                        </div>
                      )}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleBlock(activeChatFriendUid)}
                    className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium hover:bg-red-500/10 cursor-pointer"
                    style={{
                      borderColor: 'var(--oryon-border)',
                      color: activeFriendBlocked ? '#10B981' : '#EF4444',
                    }}
                  >
                    <ShieldBan className="h-3.5 w-3.5" />
                    {activeFriendBlocked ? 'Desbloquear' : 'Bloquear'}
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3 max-h-[360px]">
                  {messages.length === 0 ? (
                    <p
                      className="text-xs text-center py-8"
                      style={{ color: 'var(--oryon-text-muted)' }}
                    >
                      Sem mensagens ainda. Envia uma saudação ou incentivo!
                    </p>
                  ) : (
                    messages.map((m) => {
                      const isMine = m.senderId === myUid;
                      const ts =
                        m.createdAt && typeof m.createdAt === 'object' && m.createdAt.toDate
                          ? m.createdAt.toDate().toLocaleString('pt-PT')
                          : '';
                      return (
                        <div
                          key={m.id}
                          className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`group max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                              isMine
                                ? 'text-white rounded-tr-sm'
                                : 'oryon-surface-elevated border rounded-tl-sm'
                            }`}
                            style={{
                              backgroundColor: isMine ? 'var(--oryon-accent)' : undefined,
                            }}
                          >
                            {m.kind === 'encouragement' && (
                              <div className="text-[10px] font-semibold opacity-85 mb-0.5 flex items-center gap-1">
                                <Sparkles className="h-3 w-3" />
                                Incentivo
                              </div>
                            )}
                            <div>{m.text}</div>
                            <div className="mt-1 flex items-center justify-between gap-3 text-[10px] opacity-70">
                              <span>{ts}</span>
                              {!isMine && (
                                <button
                                  type="button"
                                  onClick={() => setReportTarget(m)}
                                  className="inline-flex items-center gap-0.5 hover:opacity-100 cursor-pointer"
                                  title="Denunciar mensagem"
                                >
                                  <Flag className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={chatEndRef} />
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendMessage();
                  }}
                  className="border-t p-3 flex items-center gap-2"
                  style={{ borderColor: 'var(--oryon-border)' }}
                >
                  <input
                    type="text"
                    disabled={activeFriendBlocked}
                    value={draftMsg}
                    onChange={(e) => setDraftMsg(e.target.value)}
                    placeholder={
                      activeFriendBlocked
                        ? 'Desbloqueia este utilizador para enviar mensagens.'
                        : 'Escreve uma mensagem...'
                    }
                    maxLength={1000}
                    className="oryon-surface-elevated flex-1 rounded-xl border px-3.5 py-2.5 text-xs outline-none disabled:opacity-50"
                  />
                  <button
                    type="submit"
                    disabled={!draftMsg.trim() || sending || activeFriendBlocked}
                    data-style={buttonStyle}
                    className="oryon-btn-primary flex h-10 w-10 items-center justify-center rounded-xl disabled:opacity-40 cursor-pointer"
                    aria-label="Enviar mensagem"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB: BLOCKED USERS */}
      {tab === 'blocked' && (
        <section className="oryon-surface rounded-2xl border p-5 space-y-3">
          <h2 className="font-display text-sm font-bold">
            Utilizadores bloqueados ({blockedUids.length})
          </h2>
          {blockedUids.length === 0 ? (
            <p className="text-xs py-6 text-center" style={{ color: 'var(--oryon-text-muted)' }}>
              Não tens nenhum utilizador bloqueado.
            </p>
          ) : (
            <div className="space-y-2.5">
              {blockedUids.map((bUid) => {
                const bp = friendProfiles[bUid];
                return (
                  <div
                    key={bUid}
                    className="oryon-surface-elevated rounded-xl border p-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <UserAvatar
                        name={bp?.displayName || 'Conta'}
                        avatarId={bp?.avatarId}
                        frameId={bp?.frameId}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold truncate">
                          {bp?.displayName || 'Utilizador bloqueado'}
                        </div>
                        <div className="text-[11px] truncate" style={{ color: 'var(--oryon-text-muted)' }}>
                          {bp?.username ? `@${bp.username}` : `ID: ${bUid.slice(0, 10)}...`}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleBlock(bUid)}
                      className="rounded-xl border border-emerald-500/40 px-3 py-1.5 text-xs font-semibold text-emerald-500 hover:bg-emerald-500/10 cursor-pointer"
                    >
                      Desbloquear
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Public Learner Profile Modal (Zero Email Exposure) */}
      {selectedFriend && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={() => setSelectedFriend(null)}
        >
          <div
            className="oryon-surface w-full max-w-md rounded-2xl border p-6 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <UserAvatar
                  name={selectedFriend.displayName}
                  avatarId={selectedFriend.avatarId}
                  frameId={selectedFriend.frameId}
                  size="lg"
                />
                <div className="min-w-0">
                  <h3 className="font-display text-lg font-bold truncate">
                    {selectedFriend.displayName}
                  </h3>
                  {selectedFriend.username && (
                    <div className="text-xs font-semibold" style={{ color: 'var(--oryon-accent-text)' }}>
                      @{selectedFriend.username}
                    </div>
                  )}
                  <div className="text-xs mt-0.5 flex flex-wrap items-center gap-2" style={{ color: 'var(--oryon-text-muted)' }}>
                    <span>Liga {selectedFriend.leagueTier}</span>
                    {selectedFriend.weeklyXp > 0 && (
                      <span>· {selectedFriend.weeklyXp} XP sem.</span>
                    )}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedFriend(null)}
                className="p-1 opacity-60 hover:opacity-100 cursor-pointer"
                aria-label="Fechar perfil"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {selectedFriend.bio && (
              <p className="text-xs leading-relaxed" style={{ color: 'var(--oryon-text-muted)' }}>
                {selectedFriend.bio}
              </p>
            )}

            {formatJoinedDate(selectedFriend.joinedAt) && (
              <div
                className="flex items-center gap-1.5 text-[11px]"
                style={{ color: 'var(--oryon-text-muted)' }}
              >
                <Calendar className="h-3.5 w-3.5" />
                Membro desde {formatJoinedDate(selectedFriend.joinedAt)}
              </div>
            )}

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="oryon-surface-elevated rounded-xl border p-3">
                <div className="text-[10px]" style={{ color: 'var(--oryon-text-muted)' }}>
                  XP total
                </div>
                <div className="font-mono-num text-base font-bold mt-0.5">
                  {selectedFriend.showXp === false ? (
                    <Lock className="mx-auto h-4 w-4 opacity-50" />
                  ) : (
                    selectedFriend.totalXp
                  )}
                </div>
              </div>
              <div className="oryon-surface-elevated rounded-xl border p-3">
                <div className="text-[10px]" style={{ color: 'var(--oryon-text-muted)' }}>
                  Ofensiva
                </div>
                <div className="font-mono-num text-base font-bold mt-0.5">
                  {selectedFriend.showStreak === false ? (
                    <Lock className="mx-auto h-4 w-4 opacity-50" />
                  ) : (
                    `${selectedFriend.streakDays ?? 0}d`
                  )}
                </div>
              </div>
              <div className="oryon-surface-elevated rounded-xl border p-3">
                <div className="text-[10px]" style={{ color: 'var(--oryon-text-muted)' }}>
                  Recorde
                </div>
                <div className="font-mono-num text-base font-bold mt-0.5">
                  {selectedFriend.showStreak === false ? (
                    <Lock className="mx-auto h-4 w-4 opacity-50" />
                  ) : (
                    `${selectedFriend.longestStreak ?? selectedFriend.streakDays ?? 0}d`
                  )}
                </div>
              </div>
            </div>

            {selectedFriend.showLanguages !== false &&
              selectedFriend.activeLanguages &&
              selectedFriend.activeLanguages.length > 0 && (
                <div className="oryon-surface-elevated rounded-xl border p-3.5 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold">
                    <Globe className="h-3.5 w-3.5" style={{ color: 'var(--oryon-accent-text)' }} />
                    Idiomas em aprendizagem
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedFriend.activeLanguages.map((code) => {
                      const info = findLanguageByVariant(code);
                      return (
                        <span
                          key={code}
                          className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium"
                          style={{ borderColor: 'var(--oryon-border)' }}
                        >
                          <span>{info.variant.flag}</span>
                          <span>{info.variant.label}</span>
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}

            {selectedFriend.showProgress !== false && (
              <div className="oryon-surface-elevated rounded-xl border p-3.5 space-y-1.5 text-xs">
                <div className="font-semibold">Comparação de progresso</div>
                <div className="flex justify-between">
                  <span>Tu: {completedLessonsCount} lições</span>
                  <span>
                    {selectedFriend.displayName}: {selectedFriend.completedLessonsCount ?? 0} lições
                  </span>
                </div>
              </div>
            )}

            {selectedFriend.showAchievements !== false && (
              <div
                className="text-xs flex items-center justify-between px-1"
                style={{ color: 'var(--oryon-text-muted)' }}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Award className="h-3.5 w-3.5" style={{ color: 'var(--oryon-accent-text)' }} />
                  Emblemas: {selectedFriend.unlockedBadgeIds?.length ?? 0}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Trophy className="h-3.5 w-3.5 text-amber-400" />
                  Troféus: {selectedFriend.unlockedTrophyIds?.length ?? 0}
                </span>
              </div>
            )}

            {/* Contextual Profile Actions */}
            <div
              className="flex flex-wrap items-center gap-2 pt-3 border-t"
              style={{ borderColor: 'var(--oryon-border)' }}
            >
              {!selectedIsBlocked && selectedRel?.status === 'accepted' && (
                <>
                  <button
                    type="button"
                    onClick={() => openChatWith(selectedFriend.uid)}
                    data-style={buttonStyle}
                    className="oryon-btn-primary inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    Enviar mensagem
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      removeFriendship(selectedRel.id).then(() => {
                        showNotice('Amigo removido.');
                        setSelectedFriend(null);
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-medium text-red-400 hover:bg-red-500/10 cursor-pointer"
                    style={{ borderColor: 'var(--oryon-border)' }}
                  >
                    <UserMinus className="h-3.5 w-3.5" />
                    Remover
                  </button>
                </>
              )}

              {!selectedIsBlocked &&
                selectedRel?.status === 'pending' &&
                selectedRel.requesterId !== myUid && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleRespondRequest(selectedRel, true)}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Aceitar pedido
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRespondRequest(selectedRel, false)}
                      className="rounded-xl border px-3.5 py-2 text-xs font-medium cursor-pointer"
                      style={{ borderColor: 'var(--oryon-border)' }}
                    >
                      Recusar
                    </button>
                  </>
                )}

              {!selectedIsBlocked &&
                (!selectedRel ||
                  (selectedRel.status !== 'accepted' &&
                    selectedRel.status !== 'pending' &&
                    selectedRel.status !== 'declined')) && (
                  <button
                    type="button"
                    onClick={() => handleSendFriendRequest(selectedFriend)}
                    data-style={buttonStyle}
                    className="oryon-btn-primary inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Adicionar amigo
                  </button>
                )}

              <div className="flex w-full items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleToggleBlock(selectedFriend.uid)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium hover:underline cursor-pointer"
                  style={{ color: selectedIsBlocked ? '#10B981' : '#EF4444' }}
                >
                  <ShieldBan className="h-3.5 w-3.5" />
                  {selectedIsBlocked ? 'Desbloquear conta' : 'Bloquear conta'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setReportUserTarget(selectedFriend);
                    setSelectedFriend(null);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-medium opacity-75 hover:opacity-100 hover:text-red-400 cursor-pointer"
                >
                  <Flag className="h-3.5 w-3.5" />
                  Denunciar conta
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Report Message Modal */}
      {reportTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={() => setReportTarget(null)}
        >
          <div
            className="oryon-surface w-full max-w-sm rounded-2xl border p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-base font-bold">Denunciar mensagem</h3>
            <p
              className="text-xs rounded-lg border p-2.5 opacity-80"
              style={{ borderColor: 'var(--oryon-border)' }}
            >
              &ldquo;{reportTarget.text.slice(0, 120)}&rdquo;
            </p>
            <textarea
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              maxLength={300}
              rows={3}
              placeholder="Indica brevemente o motivo da denúncia..."
              className="oryon-surface-elevated w-full rounded-xl border p-3 text-xs outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="rounded-xl border px-3.5 py-2 text-xs cursor-pointer"
                style={{ borderColor: 'var(--oryon-border)' }}
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={!reportReason.trim()}
                onClick={handleSubmitReport}
                className="rounded-xl bg-red-600 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-40"
              >
                Enviar denúncia
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Report Account Modal */}
      {reportUserTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={() => setReportUserTarget(null)}
        >
          <div
            className="oryon-surface w-full max-w-sm rounded-2xl border p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-base font-bold">Denunciar conta</h3>
            <div className="flex items-center gap-2.5 text-xs">
              <UserAvatar
                name={reportUserTarget.displayName}
                avatarId={reportUserTarget.avatarId}
                frameId={reportUserTarget.frameId}
                size="sm"
              />
              <div>
                <div className="font-semibold">{reportUserTarget.displayName}</div>
                {reportUserTarget.username && (
                  <div style={{ color: 'var(--oryon-text-muted)' }}>
                    @{reportUserTarget.username}
                  </div>
                )}
              </div>
            </div>
            <textarea
              value={reportUserReason}
              onChange={(e) => setReportUserReason(e.target.value)}
              maxLength={300}
              rows={3}
              placeholder="Descreve o motivo da denúncia (ex.: assédio, spam, nome impróprio)..."
              className="oryon-surface-elevated w-full rounded-xl border p-3 text-xs outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportUserTarget(null)}
                className="rounded-xl border px-3.5 py-2 text-xs cursor-pointer"
                style={{ borderColor: 'var(--oryon-border)' }}
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={!reportUserReason.trim()}
                onClick={handleSubmitUserReport}
                className="rounded-xl bg-red-600 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-40"
              >
                Enviar denúncia
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
