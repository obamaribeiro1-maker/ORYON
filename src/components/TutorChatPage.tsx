import React, { useEffect, useRef, useState } from 'react';
import {
  Send,
  Trash2,
  AlertCircle,
  WifiOff,
  Loader2,
  MessageSquareText,
} from 'lucide-react';
import type {
  CEFRLevel,
  ReferenceLanguageCode,
  TutorMessage,
} from '../types/oryon';
import type { AudioSpeedMode } from '../hooks/useSpeech';
import { findLanguageByVariant, getReferenceLanguageInfo } from '../data/languages';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { AudioSpeedButtons } from './AudioSpeedButtons';

interface TutorChatPageProps {
  targetVariant: string;
  referenceLanguage: ReferenceLanguageCode;
  level: CEFRLevel;
  history: TutorMessage[];
  buttonStyle: 'solid' | 'gradient';
  onAddMessage: (msg: TutorMessage) => void;
  onClearHistory: () => void;
  onSpeak: (text: string, lang: string, rateOverride?: number) => void;
  speakingText?: string | null;
  activeSpeed?: AudioSpeedMode | null;
}

const QUICK_PROMPTS = [
  'Como se diz "bom dia" no idioma que estou a aprender?',
  'Traduz esta frase: Eu gosto de aprender idiomas.',
  'Dá-me uma frase útil para um café com tradução.',
  'Qual é a diferença entre "bonjour" e "bonsoir"?',
];

export const TutorChatPage: React.FC<TutorChatPageProps> = ({
  targetVariant,
  referenceLanguage,
  level,
  history,
  buttonStyle,
  onAddMessage,
  onClearHistory,
  onSpeak,
  speakingText = null,
  activeSpeed = null,
}) => {
  const isOnline = useOnlineStatus();
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [serviceStatus, setServiceStatus] = useState<'checking' | 'available' | 'unavailable'>('checking');
  const endRef = useRef<HTMLDivElement>(null);

  const { variant: targetInfo } = findLanguageByVariant(targetVariant);
  const refInfo = getReferenceLanguageInfo(referenceLanguage);

  useEffect(() => {
    if (!isOnline) {
      setServiceStatus('unavailable');
      return;
    }
    let active = true;
    fetch('/api/tutor/status')
      .then((res) => (res.ok ? res.json() : { available: false }))
      .then((data) => {
        if (active) setServiceStatus(data?.available ? 'available' : 'unavailable');
      })
      .catch(() => {
        if (active) setServiceStatus('unavailable');
      });
    return () => {
      active = false;
    };
  }, [isOnline]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history.length, loading]);

  const sendMessage = async (rawText?: string) => {
    const text = (rawText ?? input).trim();
    if (!text || loading) return;

    const userMsg: TutorMessage = {
      id: `tm_u_${Date.now()}`,
      role: 'user',
      text,
      timestamp: new Date().toISOString(),
      targetVariant,
      referenceVariant: referenceLanguage,
    };
    onAddMessage(userMsg);
    setInput('');

    if (!isOnline) {
      onAddMessage({
        id: `tm_e_${Date.now() + 1}`,
        role: 'error',
        errorCode: 'OFFLINE',
        text: 'Sem ligação à Internet. O Tutor Chat necessita de conexão ao servidor para processar respostas em tempo real.',
        timestamp: new Date().toISOString(),
      });
      return;
    }

    setLoading(true);
    try {
      const cleanHistory = history
        .filter((m) => m.role === 'user' || m.role === 'assistant')
        .slice(-12)
        .map((m) => ({ role: m.role as 'user' | 'assistant', text: m.text }));

      const res = await fetch('/api/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: cleanHistory,
          referenceLanguage: refInfo.label,
          referenceVariant: refInfo.code,
          targetLanguage: targetInfo.label,
          targetVariant: targetInfo.code,
          level,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        reply?: string;
        error?: string;
        message?: string;
      };

      if (!res.ok || !data.reply) {
        onAddMessage({
          id: `tm_e_${Date.now() + 2}`,
          role: 'error',
          errorCode: data.error || `HTTP_${res.status}`,
          text:
            data.message ||
            `Não foi possível processar o pedido (código ${res.status}). Verifica a ligação ao servidor.`,
          timestamp: new Date().toISOString(),
        });
        return;
      }

      onAddMessage({
        id: `tm_a_${Date.now() + 3}`,
        role: 'assistant',
        text: data.reply,
        timestamp: new Date().toISOString(),
        targetVariant,
        referenceVariant: referenceLanguage,
      });
    } catch {
      onAddMessage({
        id: `tm_e_${Date.now() + 4}`,
        role: 'error',
        errorCode: 'NETWORK_ERROR',
        text: 'Falha de comunicação com o servidor do Tutor Chat. Tenta novamente dentro de momentos.',
        timestamp: new Date().toISOString(),
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex h-[calc(100dvh-4.5rem)] lg:h-dvh max-w-4xl flex-col px-4 py-5 sm:px-6 lg:px-8">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b" style={{ borderColor: 'var(--oryon-border)' }}>
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--oryon-accent-text)' }}>
            <MessageSquareText className="h-4 w-4" />
            Tutor de idiomas
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-bold truncate">Tutor Chat</h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--oryon-text-muted)' }}>
            {refInfo.flag} {refInfo.shortLabel} → {targetInfo.flag} {targetInfo.label} ({targetInfo.code}) · Nível {level}
          </p>
        </div>
        {history.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
            style={{ borderColor: 'var(--oryon-border)', color: 'var(--oryon-text-muted)' }}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Limpar conversa
          </button>
        )}
      </header>

      {/* Honest connectivity/service notice */}
      {!isOnline && (
        <div className="mt-3 flex items-center gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-500">
          <WifiOff className="h-4 w-4 shrink-0" />
          <span>Estás offline. O Tutor Chat precisa de ligação à Internet para responder. As lições e o dicionário continuam disponíveis localmente.</span>
        </div>
      )}
      {isOnline && serviceStatus === 'unavailable' && (
        <div className="mt-3 flex items-center gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-500">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>O serviço de IA do servidor não está disponível neste momento. As mensagens enviadas irão indicar o erro real retornado pelo servidor.</span>
        </div>
      )}

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto py-5 space-y-4">
        {history.length === 0 ? (
          <div className="oryon-surface rounded-2xl border p-6 sm:p-8 space-y-5">
            <div className="space-y-1.5">
              <h2 className="font-display text-lg font-bold">
                Pergunta, traduz ou corrige frases em {targetInfo.label}
              </h2>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--oryon-text-muted)' }}>
                Podes escrever naturalmente em {refInfo.label} ou em {targetInfo.label}. As respostas
                são diretas, respeitam variantes regionais e adaptam-se ao nível {level}.
              </p>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendMessage(q)}
                  className="oryon-surface-elevated rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition-colors hover:opacity-90 cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          history.map((msg) => {
            if (msg.role === 'user') {
              return (
                <div key={msg.id} className="flex justify-end">
                  <div
                    className="max-w-[85%] rounded-2xl rounded-tr-sm px-4 py-3 text-sm leading-relaxed text-white"
                    style={{ backgroundColor: 'var(--oryon-accent)' }}
                  >
                    {msg.text}
                  </div>
                </div>
              );
            }
            if (msg.role === 'error') {
              return (
                <div key={msg.id} className="flex justify-start">
                  <div className="max-w-[90%] rounded-2xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs leading-relaxed text-red-400">
                    <div className="flex items-center gap-1.5 font-semibold mb-1">
                      <AlertCircle className="h-3.5 w-3.5" />
                      Erro ao processar pedido{msg.errorCode ? ` (${msg.errorCode})` : ''}
                    </div>
                    <div>{msg.text}</div>
                  </div>
                </div>
              );
            }
            return (
              <div key={msg.id} className="flex justify-start">
                <div className="oryon-surface max-w-[88%] rounded-2xl rounded-tl-sm border px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap space-y-2">
                  <div>{msg.text}</div>
                  <div className="flex items-center justify-end pt-1">
                    <AudioSpeedButtons
                      text={msg.text}
                      lang={targetInfo.speechLang}
                      onSpeak={onSpeak}
                      size="sm"
                      speakingText={speakingText}
                      activeSpeed={activeSpeed}
                    />
                  </div>
                </div>
              </div>
            );
          })
        )}

        {loading && (
          <div className="flex justify-start">
            <div className="oryon-surface inline-flex items-center gap-2 rounded-2xl border px-4 py-3 text-xs" style={{ color: 'var(--oryon-text-muted)' }}>
              <Loader2 className="h-4 w-4 animate-spin" style={{ color: 'var(--oryon-accent-text)' }} />
              A pensar na resposta...
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="pt-3 border-t flex items-end gap-2.5"
        style={{ borderColor: 'var(--oryon-border)' }}
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Escreve uma palavra, frase ou pedido de correção..."
          className="oryon-surface-elevated flex-1 rounded-xl border px-4 py-3 text-sm outline-none focus:ring-2"
          style={{ ['--tw-ring-color' as string]: 'var(--oryon-accent)' }}
        />
        <button
          type="submit"
          disabled={!input.trim() || loading}
          data-style={buttonStyle}
          className="oryon-btn-primary inline-flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-xl disabled:opacity-40 cursor-pointer"
          aria-label="Enviar mensagem"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
};
