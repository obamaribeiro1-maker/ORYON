import React, { useState } from 'react';
import {
  Home,
  BookOpen,
  Dumbbell,
  Users,
  Trophy,
  Target,
  ShoppingBag,
  BookText,
  MessageSquareText,
  User,
  Settings,
  MoreHorizontal,
  Bell,
  X,
  Globe2,
  Shield,
  LogOut,
} from 'lucide-react';
import type { NavSection } from '../types/oryon';
import { OryonLogo } from './OryonLogo';

interface SidebarProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  unreviewedMistakesCount: number;
  unreadNotificationsCount: number;
  unreadSocialCount: number;
  onOpenNotifications: () => void;
  isAuthenticated?: boolean;
  onVisitHome?: () => void;
  onOpenPrivacy?: () => void;
  onSignOut?: () => void;
}

export const NAV_ITEMS: {
  id: NavSection;
  label: string;
  shortLabel: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'home', label: 'Início', shortLabel: 'Início', icon: Home },
  { id: 'courses', label: 'Meus cursos', shortLabel: 'Cursos', icon: BookOpen },
  { id: 'practice', label: 'Praticar', shortLabel: 'Praticar', icon: Dumbbell },
  { id: 'friends', label: 'Amigos', shortLabel: 'Amigos', icon: Users },
  { id: 'leagues', label: 'Ligas', shortLabel: 'Ligas', icon: Trophy },
  { id: 'missions', label: 'Missões', shortLabel: 'Missões', icon: Target },
  { id: 'shop', label: 'Loja', shortLabel: 'Loja', icon: ShoppingBag },
  { id: 'dictionary', label: 'Dicionário', shortLabel: 'Dicionário', icon: BookText },
  { id: 'tutor', label: 'Tutor Chat', shortLabel: 'Tutor', icon: MessageSquareText },
  { id: 'profile', label: 'Perfil', shortLabel: 'Perfil', icon: User },
  { id: 'settings', label: 'Definições', shortLabel: 'Definições', icon: Settings },
];

const MOBILE_PRIMARY_IDS: NavSection[] = ['home', 'friends', 'practice', 'tutor'];

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onNavigate,
  unreviewedMistakesCount,
  unreadNotificationsCount,
  unreadSocialCount,
  onOpenNotifications,
  isAuthenticated = false,
  onVisitHome,
  onOpenPrivacy,
  onSignOut,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSelect = (id: NavSection) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <>
      {/* Desktop Fixed Left Sidebar */}
      <aside
        className="relative z-20 hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 lg:sticky lg:top-0 lg:h-dvh border-r px-3.5 py-5"
        style={{
          backgroundColor: 'var(--oryon-surface)',
          borderColor: 'var(--oryon-border)',
        }}
      >
        <div className="flex items-center justify-between px-2 mb-6">
          <button
            type="button"
            onClick={() => handleSelect('home')}
            className="text-left cursor-pointer focus-visible:outline-none"
          >
            <OryonLogo size="md" />
          </button>
          <button
            type="button"
            onClick={onOpenNotifications}
            className="relative flex h-9 w-9 items-center justify-center rounded-xl hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
            aria-label="Abrir notificações"
          >
            <Bell className="h-[18px] w-[18px]" />
            {unreadNotificationsCount > 0 && (
              <span
                className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 font-mono-num text-[10px] font-bold text-white"
                style={{ backgroundColor: '#EF4444' }}
              >
                {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
              </span>
            )}
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto" aria-label="Navegação principal">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            const badgeCount =
              item.id === 'practice'
                ? unreviewedMistakesCount
                : item.id === 'friends'
                ? unreadSocialCount
                : 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className="oryon-accent-ring flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all whitespace-nowrap cursor-pointer"
                style={{
                  backgroundColor: isActive
                    ? 'color-mix(in srgb, var(--oryon-accent) 16%, transparent)'
                    : 'transparent',
                  color: isActive ? 'var(--oryon-accent)' : 'var(--oryon-text)',
                }}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="h-[18px] w-[18px] shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {badgeCount > 0 && (
                  <span
                    className="font-mono-num text-[11px] font-bold"
                    style={{ color: item.id === 'friends' ? '#EF4444' : 'var(--oryon-accent)' }}
                  >
                    {badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div
          className="mt-4 pt-3 border-t px-2 text-xs space-y-2"
          style={{ borderColor: 'var(--oryon-border)', color: 'var(--oryon-text-muted)' }}
        >
          {(onVisitHome || onOpenPrivacy || (isAuthenticated && onSignOut)) && (
            <div className="flex flex-col gap-0.5">
              {onVisitHome && (
                <button
                  type="button"
                  onClick={onVisitHome}
                  className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[11px] font-medium transition-colors hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                  style={{ color: 'var(--oryon-text-muted)' }}
                >
                  <Globe2 className="h-3.5 w-3.5 shrink-0" />
                  <span>Página inicial</span>
                </button>
              )}
              {onOpenPrivacy && (
                <button
                  type="button"
                  onClick={onOpenPrivacy}
                  className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[11px] font-medium transition-colors hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                  style={{ color: 'var(--oryon-text-muted)' }}
                >
                  <Shield className="h-3.5 w-3.5 shrink-0" />
                  <span>Privacidade</span>
                </button>
              )}
              {isAuthenticated && onSignOut && (
                <button
                  type="button"
                  onClick={onSignOut}
                  className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[11px] font-medium transition-colors hover:bg-red-500/10 hover:text-red-500 cursor-pointer"
                  style={{ color: 'var(--oryon-text-muted)' }}
                >
                  <LogOut className="h-3.5 w-3.5 shrink-0" />
                  <span>Terminar sessão</span>
                </button>
              )}
            </div>
          )}
          <div className="px-2">
            <p className="font-medium">ORYON · Gratuito</p>
            <p className="mt-0.5 opacity-80">Aprende idiomas sem limites.</p>
          </div>
        </div>
      </aside>

      {/* Mobile Compact Bottom Navigation */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t px-2 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] backdrop-blur-md"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--oryon-surface) 92%, transparent)',
          borderColor: 'var(--oryon-border)',
        }}
        aria-label="Navegação móvel"
      >
        <div className="grid grid-cols-5 items-center gap-1">
          {MOBILE_PRIMARY_IDS.map((id) => {
            const item = NAV_ITEMS.find((n) => n.id === id)!;
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelect(id)}
                className="relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium transition-colors min-h-[44px] cursor-pointer"
                style={{
                  color: isActive ? 'var(--oryon-accent)' : 'var(--oryon-text-muted)',
                }}
              >
                <Icon className="h-5 w-5" />
                <span className="whitespace-nowrap truncate max-w-full">{item.shortLabel}</span>
                {id === 'friends' && unreadSocialCount > 0 && (
                  <span className="absolute right-3 top-1 h-2 w-2 rounded-full bg-red-500" />
                )}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium transition-colors min-h-[44px] cursor-pointer"
            style={{
              color: !MOBILE_PRIMARY_IDS.includes(activeSection)
                ? 'var(--oryon-accent)'
                : 'var(--oryon-text-muted)',
            }}
          >
            <MoreHorizontal className="h-5 w-5" />
            <span className="whitespace-nowrap">Mais</span>
          </button>
        </div>
      </nav>

      {/* Mobile Full Menu Sheet */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex items-end bg-black/60 backdrop-blur-xs"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="oryon-surface w-full rounded-t-2xl border-t p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] max-h-[80dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <OryonLogo size="sm" />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-black/10 dark:hover:bg-white/10"
                aria-label="Fechar menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className="flex items-center gap-3 rounded-xl border p-3.5 text-sm font-medium text-left transition-colors min-h-[48px] cursor-pointer"
                    style={{
                      borderColor: isActive ? 'var(--oryon-accent)' : 'var(--oryon-border)',
                      backgroundColor: isActive
                        ? 'color-mix(in srgb, var(--oryon-accent) 14%, transparent)'
                        : 'transparent',
                      color: isActive ? 'var(--oryon-accent)' : 'var(--oryon-text)',
                    }}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
            {(onVisitHome || onOpenPrivacy || (isAuthenticated && onSignOut)) && (
              <div
                className="mt-4 pt-3 border-t flex flex-wrap items-center gap-2"
                style={{ borderColor: 'var(--oryon-border)' }}
              >
                {onVisitHome && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onVisitHome();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                    style={{ color: 'var(--oryon-text-muted)' }}
                  >
                    <Globe2 className="h-3.5 w-3.5" />
                    Página inicial
                  </button>
                )}
                {onOpenPrivacy && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onOpenPrivacy();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                    style={{ color: 'var(--oryon-text-muted)' }}
                  >
                    <Shield className="h-3.5 w-3.5" />
                    Privacidade
                  </button>
                )}
                {isAuthenticated && onSignOut && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onSignOut();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-red-500 hover:bg-red-500/10 cursor-pointer ml-auto"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Terminar sessão
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
