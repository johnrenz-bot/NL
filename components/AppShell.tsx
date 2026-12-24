'use client';

import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Bell,
  BookOpen,
  Bookmark,
  ChevronDown,
  Coffee,
  Compass,
  Contrast,
  Film,
  Gamepad2,
  Home,
  Image as ImageIcon,
  Info,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Music,
  Palette,
  Plus,
  PlusCircle,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  UserPlus,
  User,
  Users,
  X,
} from 'lucide-react';
import { useUniverse, ThemeMode } from '@/components/UniverseContext';
import { useSupabaseAuth } from '@/components/SupabaseAuthProvider';
import { useI18n } from '@/components/I18nContext';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { CafePlayerProvider } from '@/components/cafe/CafePlayerContext';
import { PersistentCafePlayer } from '@/components/cafe/PersistentCafePlayer';
import type { TranslationKey } from '@/lib/i18n/dictionaries';
import { UniverseOverlays } from '@/components/UniverseOverlays';
import { EDITORIAL_EASE, PageTransition, RouteProgress } from '@/components/EditorialMotion';
import { BrandMark } from '@/components/BrandMark';
import { BrandBoot } from '@/components/BrandBoot';
import { Ribbon } from '@/components/NathLeeDecor';
import { ImagePreviewProvider } from '@/components/ImagePreview';
import { ArtworkFrame } from '@/components/ArtworkFrame';
import { NathLeeNameText } from '@/components/NathLeeNameText';
import { AmbientCursor } from '@/components/AmbientCursor';

interface HeaderNavItem {
  href: string;
  labelKey: TranslationKey;
  descKey: TranslationKey;
  icon: React.ComponentType<{ className?: string }>;
}

const DISCOVER_NAV: HeaderNavItem[] = [
  {
    href: '/discover?category=video-reel',
    labelKey: 'nav.video',
    descKey: 'nav.videoDesc',
    icon: Film,
  },
  {
    href: '/discover',
    labelKey: 'nav.image',
    descKey: 'nav.imageDesc',
    icon: ImageIcon,
  },
  {
    href: '/discover?category=video-au',
    labelKey: 'nav.au',
    descKey: 'nav.auDesc',
    icon: BookOpen,
  },
];

const CREATORS_NAV: HeaderNavItem[] = [
  {
    href: '/creators',
    labelKey: 'nav.creators',
    descKey: 'nav.creatorsDesc',
    icon: Users,
  },
  {
    href: '/creators/join',
    labelKey: 'nav.joinCreators',
    descKey: 'nav.joinCreatorsDesc',
    icon: UserPlus,
  },
];

const MORE_NAV: HeaderNavItem[] = [
  {
    href: '/music',
    labelKey: 'nav.music',
    descKey: 'nav.musicDesc',
    icon: Music,
  },
  {
    href: '/playground',
    labelKey: 'nav.playground',
    descKey: 'nav.playgroundDesc',
    icon: Gamepad2,
  },
  {
    href: '/dp-blast',
    labelKey: 'nav.dpBlast',
    descKey: 'nav.dpBlastDesc',
    icon: Sparkles,
  },
  {
    href: '/cafe',
    labelKey: 'nav.cafe',
    descKey: 'nav.cafeDesc',
    icon: Coffee,
  },
  {
    href: '/about',
    labelKey: 'nav.about',
    descKey: 'nav.aboutDesc',
    icon: Info,
  },
  {
    href: '/admin',
    labelKey: 'nav.admin',
    descKey: 'nav.adminDesc',
    icon: ShieldCheck,
  },
];

const ALL_NAV: Array<{ href: string; labelKey: TranslationKey }> = [
  { href: '/', labelKey: 'nav.home' },
  { href: '/nathlee', labelKey: 'nav.nathAndLee' },
  { href: '/discover', labelKey: 'nav.discover' },
  { href: '/creators', labelKey: 'nav.creators' },
  { href: '/music', labelKey: 'nav.music' },
  { href: '/playground', labelKey: 'nav.playground' },
  { href: '/dp-blast', labelKey: 'nav.dpBlast' },
  { href: '/cafe', labelKey: 'nav.cafe' },
  { href: '/about', labelKey: 'nav.about' },
  { href: '/admin', labelKey: 'nav.admin' },
];

const DOCK_ITEMS: Array<{ href: string; labelKey: TranslationKey; icon: React.ComponentType<{ className?: string; strokeWidth?: number }> }> = [
  { href: '/', labelKey: 'nav.home', icon: Home },
  { href: '/discover', labelKey: 'nav.discover', icon: Compass },
  { href: '/creators', labelKey: 'nav.creators', icon: Users },
];

const SEARCH_QUICK_PATHS: Array<{ href: string; labelKey: TranslationKey; icon: React.ComponentType<{ className?: string }> }> = [
  { href: '/discover', labelKey: 'nav.discover', icon: Compass },
  { href: '/discover?category=video-reel', labelKey: 'nav.videoReels', icon: Film },
  { href: '/discover?category=video-au', labelKey: 'nav.videoAus', icon: BookOpen },
  { href: '/discover?category=fan-art', labelKey: 'nav.fanArt', icon: Palette },
  { href: '/discover?category=poster', labelKey: 'nav.posters', icon: ImageIcon },
  { href: '/creators', labelKey: 'nav.creators', icon: Users },
  { href: '/dp-blast', labelKey: 'nav.dpBlast', icon: Sparkles },
  { href: '/cafe', labelKey: 'nav.cafe', icon: Coffee },
];

interface HeaderDropdownProps {
  label: string;
  items: HeaderNavItem[];
  open: boolean;
  active: boolean;
  onToggle: () => void;
  onClose: () => void;
  align?: 'left' | 'right';
}

/** Shared header dropdown - the existing "More" menu treatment, reused per group. */
function HeaderDropdown({
  label,
  items,
  open,
  active,
  onToggle,
  onClose,
  align = 'left',
}: HeaderDropdownProps) {
  const { t } = useI18n();
  return (
    <div className="relative">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-haspopup="menu"
        className={`relative inline-flex items-center gap-1 rounded-full px-3 py-1.5 font-label text-[11px] font-semibold uppercase tracking-[0.07em] transition-colors duration-200 cursor-pointer xl:px-3.5 ${
          active || open
            ? 'text-light-on-surface dark:text-white'
            : 'text-light-on-surface-variant hover:text-light-on-surface dark:text-on-surface-variant dark:hover:text-white'
        }`}
      >
        {(active || open) && (
          <motion.span
            layoutId="primary-nav-pill"
            transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
            className="absolute inset-0 rounded-full border border-light-outline-variant/80 bg-light-surface shadow-[0_4px_14px_-6px_rgba(0,0,0,0.2)] dark:border-white/[0.12] dark:bg-white/[0.12] dark:shadow-[0_6px_18px_-8px_rgba(0,0,0,0.65)]"
          />
        )}
        <span className="relative z-10">{label}</span>
        <ChevronDown
          className={`relative z-10 h-3.5 w-3.5 transition-transform duration-300 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            key={`${label}-menu`}
            role="menu"
            aria-label={`${label} sections`}
            initial={{ opacity: 0, y: 10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
            className={`absolute top-full z-50 mt-3 w-[340px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-[24px] border border-light-outline-variant bg-light-surface/96 p-2 shadow-[0_30px_70px_-28px_rgba(0,0,0,0.35)] backdrop-blur-2xl dark:border-white/[0.09] dark:bg-[#141414]/96 ${
              align === 'right' ? 'right-0 origin-top-right' : 'left-0 origin-top-left'
            }`}
          >
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  role="menuitem"
                  onClick={onClose}
                  className="group flex items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors hover:bg-light-surface-container dark:hover:bg-white/[0.055]"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-light-outline-variant bg-light-background text-primary transition-colors group-hover:border-light-accent-text/30 dark:border-white/[0.07] dark:bg-white/[0.04] dark:text-accent">
                    <Icon className="h-[18px] w-[18px]" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-title text-sm font-semibold text-light-on-surface dark:text-on-surface">
                      <NathLeeNameText>{t(item.labelKey)}</NathLeeNameText>
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-light-on-surface-variant dark:text-on-surface-variant">
                      {t(item.descKey)}
                    </span>
                  </span>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-light-on-surface-variant opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:opacity-100 dark:text-on-surface-variant" />
                </Link>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useI18n();
  const {
    theme,
    setTheme,
    savedIds,
    setSubmitModalOpen,
    setClaimModalOpen,
    setShelfOpen,
    shelfOpen,
    creations,
    creators,
    setActiveCreation,
  } = useUniverse();
  const { user: supabaseUser, profile: supabaseProfile, loading: supabaseAuthLoading, signOut: supabaseSignOut } = useSupabaseAuth();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [openMenu, setOpenMenu] = useState<'discover' | 'creators' | 'more' | null>(null);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menusRef = useRef<HTMLDivElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);
  const searchDesktopRef = useRef<HTMLDivElement>(null);
  const searchMobileRef = useRef<HTMLDivElement>(null);
  const searchDesktopInputRef = useRef<HTMLInputElement>(null);
  const searchMobileInputRef = useRef<HTMLInputElement>(null);
  const searchToggleRef = useRef<HTMLButtonElement>(null);
  const systemPrefersDark = useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia('(prefers-color-scheme: dark)');
      media.addEventListener('change', onChange);
      return () => media.removeEventListener('change', onChange);
    },
    () => window.matchMedia('(prefers-color-scheme: dark)').matches,
    () => false
  );

  const isAdminRoute = pathname.startsWith('/admin');
  const isMusicRoute = pathname.startsWith('/music');
  const primaryActionClass = isMusicRoute
    ? 'inline-flex items-center justify-center gap-2 rounded-full border border-white/15 bg-gradient-to-b from-[#607858] to-[#4B6043] font-label font-semibold uppercase tracking-[0.07em] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_10px_24px_-12px_rgba(75,96,67,0.65)] transition-colors hover:from-[#718568] hover:to-[#607858] active:scale-[0.965]'
    : 'nathlee-btn-primary';
  const footerGreenHeading = isMusicRoute
    ? 'text-[#4B6043] dark:text-[#718568]'
    : 'text-[#5E9E6F]';
  const resolvedTheme: 'dark' | 'light' =
    theme === 'system' ? (systemPrefersDark ? 'dark' : 'light') : theme;
  const headerOverlayDark = pathname === '/' && !scrolled && resolvedTheme === 'dark';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const [prevPathname, setPrevPathname] = useState(pathname);
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setMobileMenuOpen(false);
    setOpenMenu(null);
    setSearchOpen(false);
    setProfileMenuOpen(false);
    setNotificationsOpen(false);
  }

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (!openMenu && !searchOpen && !profileMenuOpen && !notificationsOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (openMenu && menusRef.current && !menusRef.current.contains(target)) {
        setOpenMenu(null);
      }
      if (
        searchOpen &&
        !searchDesktopRef.current?.contains(target) &&
        !searchMobileRef.current?.contains(target) &&
        !searchToggleRef.current?.contains(target)
      ) {
        setSearchOpen(false);
      }
      if (profileMenuOpen && profileMenuRef.current && !profileMenuRef.current.contains(target)) {
        setProfileMenuOpen(false);
      }
      if (notificationsOpen && notificationsRef.current && !notificationsRef.current.contains(target)) {
        setNotificationsOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenMenu(null);
        setProfileMenuOpen(false);
        setNotificationsOpen(false);
        if (searchOpen) {
          setSearchOpen(false);
          setSearchQuery('');
        }
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [openMenu, searchOpen, profileMenuOpen, notificationsOpen]);

  useEffect(() => {
    if (!searchOpen) return;
    const id = window.requestAnimationFrame(() => {
      const isDesktop = window.matchMedia('(min-width: 1024px)').matches;
      (isDesktop ? searchDesktopInputRef.current : searchMobileInputRef.current)?.focus();
    });
    return () => window.cancelAnimationFrame(id);
  }, [searchOpen]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      const isShortcut =
        (event.key === '/' && !isTyping && !event.metaKey && !event.ctrlKey && !event.altKey) ||
        ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k');
      if (!isShortcut) return;
      event.preventDefault();
      setOpenMenu(null);
      setMobileMenuOpen(false);
      setSearchOpen(true);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const isMoreActive = MORE_NAV.some((item) => isActive(item.href));

  const renderThemeButtons = (compact = false, idPrefix = 'header') => {
    const modes: Array<{ mode: ThemeMode; label: string; icon: React.ReactNode }> = [
      { mode: 'dark', label: t('common.darkMode'), icon: <Moon className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} /> },
      { mode: 'light', label: t('common.lightMode'), icon: <Sun className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} /> },
      ...(compact
        ? []
        : [{ mode: 'system' as ThemeMode, label: t('common.systemTheme'), icon: <Contrast className="h-4 w-4" /> }]),
    ];
    const resolvedTheme: 'dark' | 'light' =
      theme === 'system' ? (systemPrefersDark ? 'dark' : 'light') : theme;

    return (
      <div
        role="group"
        aria-label="Theme mode"
        className="inline-flex shrink-0 items-center rounded-full border border-light-outline/80 bg-light-surface-container/70 p-1 backdrop-blur-sm dark:border-white/[0.08] dark:bg-white/[0.04]"
      >
        {modes.map((item) => {
          // Compact (mobile) toggle has no System button, so highlight the OS-resolved mode.
          const active = compact ? resolvedTheme === item.mode : theme === item.mode;
          return (
            <button
              key={item.mode}
              type="button"
              onClick={() => setTheme(item.mode)}
              aria-label={item.label}
              aria-pressed={active}
              title={item.label}
              className={`relative grid h-8 w-8 place-items-center rounded-full transition-colors duration-200 cursor-pointer active:scale-95 ${
                active
                  ? 'text-on-primary dark:text-on-accent'
                  : 'text-light-on-surface-variant hover:text-light-on-surface dark:text-on-surface-variant dark:hover:text-on-surface'
              }`}
            >
              {active && (
                <motion.span
                  layoutId={`theme-pill-${idPrefix}`}
                  transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
                  className={`absolute inset-0 rounded-full shadow-sm ${isMusicRoute ? 'bg-[#4B6043] dark:bg-accent' : 'bg-primary dark:bg-accent'}`}
                />
              )}
              <span className="relative z-10 block">{item.icon}</span>
            </button>
          );
        })}
      </div>
    );
  };

  const openSearch = () => {
    setOpenMenu(null);
    setMobileMenuOpen(false);
    setSearchOpen(true);
  };

  const closeSearch = () => {
    setSearchOpen(false);
    setSearchQuery('');
  };

  const searchTrimmed = searchQuery.trim().toLowerCase();
  const searchWorkResults = useMemo(() => {
    if (!searchTrimmed) {
      return [...creations]
        .sort((a, b) => b.viewsCount + b.savesCount * 3 - (a.viewsCount + a.savesCount * 3))
        .slice(0, 4);
    }
    return creations
      .filter((item) =>
        [item.title, item.creatorHandle, item.categoryLabel, item.platform, item.description]
          .join(' ')
          .toLowerCase()
          .includes(searchTrimmed)
      )
      .slice(0, 5);
  }, [creations, searchTrimmed]);

  const searchCreatorResults = useMemo(() => {
    if (!searchTrimmed) return creators.slice(0, 3);
    return creators
      .filter((creator) =>
        [creator.name, creator.handle, creator.role, ...creator.specialtyTags]
          .join(' ')
          .toLowerCase()
          .includes(searchTrimmed)
      )
      .slice(0, 4);
  }, [creators, searchTrimmed]);

  const handleSearchSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const q = searchQuery.trim();
    router.push(q ? `/discover?q=${encodeURIComponent(q)}` : '/discover');
    closeSearch();
  };

  const scrollToTop = () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  };

  return (
    <MotionConfig reducedMotion="user">
      <CafePlayerProvider>
      <ImagePreviewProvider>
      <BrandBoot />
      <AmbientCursor />
      <RouteProgress />

      {isAdminRoute ? (
        <header className="sticky top-0 z-50 px-3.5 sm:px-5">
          <div className="nathlee-topbar mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-3 rounded-b-[22px] border-x border-b border-light-outline/70 bg-light-surface/85 px-3 shadow-[0_18px_48px_-30px_rgba(0,0,0,0.18)] backdrop-blur-2xl dark:border-white/[0.08] dark:bg-[#111111]/85 dark:shadow-[0_20px_50px_-26px_rgba(0,0,0,0.8)] sm:px-4">
            <div className="flex min-w-0 items-center gap-3">
              <BrandMark compact priority />
              <span className="hidden h-6 w-px bg-light-outline dark:bg-white/10 sm:block" />
              <span className="hidden truncate font-display text-xl font-bold uppercase tracking-wide text-light-on-surface dark:text-on-surface sm:block">
                {t('nav.admin')}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <LanguageSwitcher />
              <div className="hidden sm:block">{renderThemeButtons(false, 'admin')}</div>
              <Link href="/" className="nathlee-btn-secondary h-9 px-4 text-[11px]">
                {t('common.backToSite')}
              </Link>
            </div>
          </div>
        </header>
      ) : (
        <header
          className={`sticky top-0 z-50 border-b backdrop-blur-2xl transition-[background-color,border-color,box-shadow] duration-300 ${
            headerOverlayDark
              ? 'border-white/10 bg-[#080808]/55 shadow-[0_14px_38px_-24px_rgba(0,0,0,0.72)]'
              : scrolled
                ? 'border-light-outline/80 bg-light-surface/90 shadow-[0_14px_40px_-28px_rgba(0,0,0,0.18)] dark:border-white/[0.09] dark:bg-[#0D0D0D]/90 dark:shadow-[0_18px_46px_-26px_rgba(0,0,0,0.85)]'
                : 'border-light-outline-variant/80 bg-light-surface/78 dark:border-white/[0.07] dark:bg-[#0D0D0D]/72'
          }`}
        >
          {/* Subtle brand accent hairline on scroll */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#2F6B45]/45 to-transparent transition-opacity duration-300 dark:via-[#5E9E6F]/45 ${
              scrolled ? 'opacity-100' : 'opacity-0'
            }`}
          />

          <div className="mx-auto max-w-[1440px] px-3 sm:px-5 lg:px-6">
            <div className="relative">
              <div className={`grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 transition-[height] duration-300 ${scrolled ? 'h-[60px]' : 'h-[66px] sm:h-[70px]'}`}>
                {/* Left: Brand & Mobile Trigger */}
                <div className="flex min-w-0 shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(true)}
                    aria-label={t('nav.openMenu')}
                    className="nathlee-btn-icon !h-9 !w-9 !border-transparent !bg-transparent xl:hidden"
                  >
                    <Menu className="h-5 w-5" />
                  </button>
                  <div className="min-w-0 shrink-0">
                    <BrandMark compact={scrolled} priority />
                  </div>
                </div>

                {/* Center: Segmented Navigation Rail */}
                <nav
                  aria-label="Primary navigation"
                  className="hidden min-w-0 items-center justify-center xl:flex"
                >
                  {!searchOpen && (
                    <div className="inline-flex max-w-full items-center gap-0.5 overflow-visible rounded-full border border-light-outline/75 bg-light-surface-container/65 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] backdrop-blur-md dark:border-white/[0.08] dark:bg-white/[0.035] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
                      {([
                        { href: '/', labelKey: 'nav.home' },
                        { href: '/nathlee', labelKey: 'nav.nathlee' },
                      ] as Array<{ href: string; labelKey: TranslationKey }>).map((link) => {
                        const active = isActive(link.href);
                        return (
                          <Link
                            key={link.href}
                            href={link.href}
                            aria-current={active ? 'page' : undefined}
                            className={`relative inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-3 py-1.5 font-label text-[11px] font-semibold uppercase tracking-[0.07em] transition-colors duration-200 2xl:px-3.5 ${
                              active
                                ? 'text-light-on-surface dark:text-white'
                                : 'text-light-on-surface-variant hover:text-light-on-surface dark:text-on-surface-variant dark:hover:text-white'
                            }`}
                          >
                            {active && (
                              <motion.span
                                layoutId="primary-nav-pill"
                                transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
                                className="absolute inset-0 rounded-full border border-light-outline-variant/80 bg-light-surface shadow-[0_4px_14px_-6px_rgba(0,0,0,0.2)] dark:border-white/[0.12] dark:bg-white/[0.12] dark:shadow-[0_6px_18px_-8px_rgba(0,0,0,0.65)]"
                              />
                            )}
                            <span className="relative z-10"><NathLeeNameText>{t(link.labelKey)}</NathLeeNameText></span>
                          </Link>
                        );
                      })}

                      <div ref={menusRef} className="flex items-center gap-0.5">
                        <HeaderDropdown
                          label={t('nav.creators')}
                          items={CREATORS_NAV}
                          open={openMenu === 'creators'}
                          active={isActive('/creators')}
                          onToggle={() => setOpenMenu((prev) => (prev === 'creators' ? null : 'creators'))}
                          onClose={() => setOpenMenu(null)}
                        />
                        <HeaderDropdown
                          label={t('nav.discover')}
                          items={DISCOVER_NAV}
                          open={openMenu === 'discover'}
                          active={isActive('/discover')}
                          onToggle={() => setOpenMenu((prev) => (prev === 'discover' ? null : 'discover'))}
                          onClose={() => setOpenMenu(null)}
                        />
                        <HeaderDropdown
                          label={t('nav.more')}
                          items={MORE_NAV}
                          open={openMenu === 'more'}
                          active={isMoreActive}
                          onToggle={() => setOpenMenu((prev) => (prev === 'more' ? null : 'more'))}
                          onClose={() => setOpenMenu(null)}
                          align="right"
                        />
                      </div>
                    </div>
                  )}

                  {searchOpen && (
                    <div ref={searchDesktopRef} className="relative hidden w-full max-w-[720px] lg:block">
                      <form onSubmit={handleSearchSubmit} className="relative">
                        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant dark:text-on-surface-variant" />
                        <input
                          ref={searchDesktopInputRef}
                          type="search"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder={t('nav.searchPlaceholder')}
                          aria-label={t('nav.searchArchive')}
                          className="h-11 w-full rounded-full border border-light-outline/80 bg-light-surface-container/75 pl-10 pr-12 font-body text-sm text-light-on-surface outline-none transition-colors placeholder:text-light-on-surface-variant/70 focus:border-light-accent-text/50 dark:border-white/10 dark:bg-white/[0.05] dark:text-on-surface dark:placeholder:text-on-surface-variant/65 dark:focus:border-accent/45"
                        />
                        <button
                          type="button"
                          onClick={closeSearch}
                          aria-label={t('nav.closeSearch')}
                          className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-light-on-surface-variant transition-colors hover:bg-light-surface hover:text-light-on-surface dark:text-on-surface-variant dark:hover:bg-white/10 dark:hover:text-on-surface"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </form>

                      <div className="absolute left-0 right-0 top-[calc(100%+0.75rem)] overflow-hidden rounded-[24px] border border-light-outline-variant bg-light-surface/96 p-3 shadow-[0_30px_70px_-28px_rgba(0,0,0,0.35)] backdrop-blur-2xl dark:border-white/[0.09] dark:bg-[#141414]/96">
                        {!searchTrimmed && (
                          <div className="mb-3">
                            <p className="px-2 pb-2 font-label text-[10px] font-semibold uppercase tracking-[0.16em] text-light-on-surface-variant dark:text-on-surface-variant">{t('nav.quickPaths')}</p>
                            <div className="flex flex-wrap gap-2">
                              {SEARCH_QUICK_PATHS.map((path) => {
                                const Icon = path.icon;
                                return (
                                  <Link key={path.href} href={path.href} onClick={closeSearch} className="inline-flex items-center gap-1.5 rounded-full border border-light-outline bg-light-surface/70 px-3 py-1.5 font-label text-[10px] font-semibold uppercase tracking-[0.08em] text-light-on-surface transition-colors hover:border-light-accent-text/50 hover:text-light-accent-text dark:border-outline dark:bg-white/[0.035] dark:text-on-surface dark:hover:border-accent/50 dark:hover:text-accent">
                                    <Icon className="h-3.5 w-3.5" />
                                    <NathLeeNameText>{t(path.labelKey)}</NathLeeNameText>
                                  </Link>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                          <div className={searchCreatorResults.length > 0 ? 'md:col-span-7' : 'md:col-span-12'}>
                            <div className="mb-2 flex items-center justify-between gap-3 px-2">
                              <span className="font-label text-[10px] font-semibold uppercase tracking-[0.16em] text-light-on-surface-variant dark:text-on-surface-variant">
                                {searchTrimmed ? t('nav.matchingWorks') : t('nav.trendingArchive')}
                              </span>
                              {searchTrimmed && <span className="font-label text-[10px] font-semibold uppercase tracking-[0.12em] text-light-accent-text dark:text-accent">{searchWorkResults.length} {t('common.found')}</span>}
                            </div>
                            {searchWorkResults.length === 0 ? (
                              <p className="px-2 py-4 text-sm text-light-on-surface-variant dark:text-on-surface-variant">{t('nav.noWorksMatch', { query: searchQuery.trim() })}</p>
                            ) : (
                              <div className="flex flex-col gap-1">
                                {searchWorkResults.map((work) => (
                                  <button
                                    key={work.id}
                                    type="button"
                                    onClick={() => { closeSearch(); setActiveCreation(work); }}
                                    className="group flex w-full items-center gap-3 rounded-2xl p-2 text-left transition-colors hover:bg-light-surface-container dark:hover:bg-white/[0.05]"
                                  >
                                    <span className="h-11 w-11 shrink-0 overflow-hidden rounded-xl">
                                      <ArtworkFrame src={work.image} alt={work.title} variant={work.posterVariant} code={work.categoryLabel} />
                                    </span>
                                    <span className="min-w-0 flex-1">
                                      <span className="block truncate font-title text-sm font-semibold text-light-on-surface group-hover:text-light-accent-text dark:text-on-surface dark:group-hover:text-accent">{work.title}</span>
                                      <span className="mt-0.5 block truncate font-label text-[10px] font-semibold uppercase tracking-[0.1em] text-light-on-surface-variant dark:text-on-surface-variant">{work.categoryLabel} · @{work.creatorHandle}</span>
                                    </span>
                                    <ArrowRight className="h-4 w-4 shrink-0 text-light-on-surface-variant dark:text-on-surface-variant" />
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                          <div className={searchCreatorResults.length > 0 ? 'md:col-span-5' : 'hidden'}>
                            <div className="mb-2 px-2 font-label text-[10px] font-semibold uppercase tracking-[0.16em] text-light-on-surface-variant dark:text-on-surface-variant">
                              {searchTrimmed ? 'Creators' : 'Featured creators'}
                            </div>
                            <div className="flex flex-col gap-1">
                              {searchCreatorResults.map((creator) => (
                                <Link key={creator.id} href={`/creators/${creator.handle}`} onClick={closeSearch} className="group flex items-center gap-3 rounded-2xl p-2 transition-colors hover:bg-light-surface-container dark:hover:bg-white/[0.05]">
                                  <span className="h-10 w-10 shrink-0 overflow-hidden rounded-full border border-light-outline-variant dark:border-white/10">
                                    <ArtworkFrame src={creator.avatarUrl} alt={creator.name} variant={creator.posterVariant} monogram={creator.monogram} imgClassName="object-top" />
                                  </span>
                                  <span className="min-w-0 flex-1">
                                    <span className="block truncate font-title text-sm font-semibold text-light-on-surface group-hover:text-light-accent-text dark:text-on-surface dark:group-hover:text-accent">{creator.name}</span>
                                    <span className="block truncate text-[11px] text-light-on-surface-variant dark:text-on-surface-variant">@{creator.handle}</span>
                                  </span>
                                </Link>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="mt-3 flex items-center justify-between gap-3 border-t border-light-outline-variant px-2 pt-3 dark:border-outline-variant">
                          <span className="font-label text-[10px] font-semibold uppercase tracking-[0.12em] text-light-on-surface-variant dark:text-on-surface-variant">Enter to search the full archive</span>
                          <button type="button" onClick={() => { const q = searchQuery.trim(); router.push(q ? `/discover?q=${encodeURIComponent(q)}` : '/discover'); closeSearch(); }} className="nathlee-btn-primary h-9 px-4 text-[11px]">
                            <span>{searchQuery.trim() ? 'Search Archive' : 'Browse Discover'}</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </nav>

                {/* Right: Utility Controls & Account */}
                <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                  <button
                    ref={searchToggleRef}
                    type="button"
                    onClick={() => (searchOpen ? closeSearch() : openSearch())}
                    aria-label={searchOpen ? t('nav.closeSearch') : t('nav.searchArchive')}
                    aria-expanded={searchOpen}
                    className="inline-flex h-9 w-9 items-center justify-center gap-2 rounded-full border border-light-outline/80 bg-light-surface/70 text-light-on-surface-variant transition-colors hover:border-light-accent-text/40 hover:text-light-on-surface dark:border-white/[0.09] dark:bg-white/[0.04] dark:text-on-surface-variant dark:hover:border-accent/40 dark:hover:text-white cursor-pointer sm:h-10 sm:w-10"
                  >
                    {searchOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
                  </button>

                  <div ref={notificationsRef} className="relative">
                    <button
                      type="button"
                      onClick={() => { setNotificationsOpen((v) => !v); setProfileMenuOpen(false); setOpenMenu(null); }}
                      aria-label="Notifications"
                      aria-expanded={notificationsOpen}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-light-outline/80 bg-light-surface/70 text-light-on-surface-variant transition-colors hover:border-light-accent-text/40 hover:text-light-on-surface dark:border-white/[0.09] dark:bg-white/[0.04] dark:text-on-surface-variant dark:hover:border-accent/40 dark:hover:text-white cursor-pointer sm:h-10 sm:w-10"
                    >
                      <Bell className="h-4 w-4" />
                    </button>
                    <AnimatePresence>
                      {notificationsOpen && (
                        <motion.div
                          key="notifications-menu"
                          initial={{ opacity: 0, y: 8, scale: 0.97 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 6, scale: 0.97 }}
                          transition={{ duration: 0.18, ease: EDITORIAL_EASE }}
                          className="absolute right-0 top-full z-[60] mt-2 w-72 overflow-hidden rounded-2xl border border-light-outline-variant bg-light-surface/96 p-4 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.35)] backdrop-blur-2xl dark:border-white/[0.09] dark:bg-[#141414]/96"
                        >
                          <p className="font-label text-[10px] font-semibold uppercase tracking-[0.14em] text-light-on-surface-variant dark:text-on-surface-variant">Notifications</p>
                          <p className="mt-2 text-sm text-light-on-surface dark:text-on-surface">You’re all caught up.</p>
                          <p className="mt-1 text-xs text-light-on-surface-variant dark:text-on-surface-variant">New activity and updates will appear here.</p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  <div className="hidden md:block">{renderThemeButtons(false, 'header')}</div>

                  <LanguageSwitcher />

                  <span aria-hidden="true" className="hidden h-5 w-px bg-light-outline-variant dark:bg-white/10 lg:block" />

                  <button
                    type="button"
                    onClick={() => setShelfOpen(true)}
                    aria-label={`${t('nav.savedShelf')} (${savedIds.length})`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-light-outline/80 bg-light-surface/70 px-2.5 text-light-on-surface transition-colors hover:border-light-accent-text/45 dark:border-white/[0.09] dark:bg-white/[0.04] dark:text-on-surface dark:hover:border-accent/45 cursor-pointer sm:h-10 sm:gap-2 sm:px-3"
                  >
                    <Bookmark className="h-4 w-4 text-light-accent-text dark:text-accent" />
                    <span className="hidden font-label text-[11px] font-semibold uppercase tracking-[0.08em] xl:inline">{t('nav.shelf')}</span>
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-light-surface-container px-1.5 font-label text-[10px] font-semibold tabular-nums text-light-on-surface-variant dark:bg-white/[0.1] dark:text-on-surface">
                      {savedIds.length}
                    </span>
                  </button>

                  {supabaseAuthLoading ? (
                    <div className="h-9 w-9 animate-pulse rounded-full bg-light-surface-container dark:bg-white/[0.08] sm:h-10 sm:w-10" aria-label="Loading account" />
                  ) : supabaseUser ? (
                    <div ref={profileMenuRef} className="relative">
                      <button
                        type="button"
                        onClick={() => { setProfileMenuOpen((v) => !v); setNotificationsOpen(false); setOpenMenu(null); }}
                        aria-label="Open account menu"
                        aria-expanded={profileMenuOpen}
                        className="relative inline-flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-light-outline/80 bg-gradient-to-br from-nath-mint/70 to-nath-pink/60 text-[#0A0A0A] transition-transform hover:scale-[1.03] dark:border-white/[0.12] sm:h-10 sm:w-10"
                      >
                        {(supabaseProfile?.avatar_url || (typeof supabaseUser.user_metadata?.avatar_url === 'string' ? supabaseUser.user_metadata.avatar_url : null) || (typeof supabaseUser.user_metadata?.picture === 'string' ? supabaseUser.user_metadata.picture : null)) ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={(supabaseProfile?.avatar_url || (supabaseUser.user_metadata?.avatar_url as string | undefined) || (supabaseUser.user_metadata?.picture as string | undefined)) ?? ''}
                            alt={supabaseProfile?.display_name || supabaseProfile?.username || 'Profile'}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="font-display text-[11px] font-extrabold uppercase">
                            {(supabaseProfile?.display_name || supabaseProfile?.username || supabaseUser.email || 'N').slice(0, 2)}
                          </span>
                        )}
                      </button>

                      <AnimatePresence>
                        {profileMenuOpen && (
                          <motion.div
                            key="profile-menu"
                            initial={{ opacity: 0, y: 8, scale: 0.97 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 6, scale: 0.97 }}
                            transition={{ duration: 0.18, ease: EDITORIAL_EASE }}
                            className="absolute right-0 top-full z-[60] mt-2 w-[min(20rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-light-outline-variant bg-light-surface/96 p-2 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.35)] backdrop-blur-2xl dark:border-white/[0.09] dark:bg-[#141414]/96"
                          >
                            <div className="flex items-center gap-3 rounded-xl px-3 py-3">
                              <div className="relative grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-nath-mint/70 to-nath-pink/60 font-display text-sm font-extrabold uppercase text-[#0A0A0A]">
                                {(supabaseProfile?.display_name || supabaseProfile?.username || supabaseUser.email || 'N').slice(0, 2)}
                                {(supabaseProfile?.avatar_url || (typeof supabaseUser.user_metadata?.avatar_url === 'string' ? supabaseUser.user_metadata.avatar_url : null) || (typeof supabaseUser.user_metadata?.picture === 'string' ? supabaseUser.user_metadata.picture : null)) && (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={(supabaseProfile?.avatar_url || (supabaseUser.user_metadata?.avatar_url as string | undefined) || (supabaseUser.user_metadata?.picture as string | undefined)) ?? ''}
                                    alt=""
                                    referrerPolicy="no-referrer"
                                    className="absolute inset-0 h-full w-full object-cover"
                                  />
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="truncate font-title text-sm font-semibold text-light-on-surface dark:text-on-surface">
                                  {supabaseProfile?.display_name || supabaseProfile?.username || 'NathLee Member'}
                                </p>
                                <p className="truncate text-xs text-light-on-surface-variant dark:text-on-surface-variant">
                                  {supabaseProfile?.username ? `@${supabaseProfile.username}` : supabaseUser.email || 'Signed in'}
                                </p>
                              </div>
                            </div>

                            <div className="my-1 h-px bg-light-outline-variant dark:bg-white/[0.08]" />

                            <Link href="/profile" onClick={() => setProfileMenuOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-light-on-surface transition-colors hover:bg-light-surface-container dark:text-on-surface dark:hover:bg-white/[0.06]">
                              <User className="h-4 w-4 text-light-on-surface-variant dark:text-on-surface-variant" />
                              <span>Profile</span>
                            </Link>
                            <Link href="/profile#settings" onClick={() => setProfileMenuOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-light-on-surface transition-colors hover:bg-light-surface-container dark:text-on-surface dark:hover:bg-white/[0.06]">
                              <Settings className="h-4 w-4 text-light-on-surface-variant dark:text-on-surface-variant" />
                              <span>Settings</span>
                            </Link>

                            <div className="my-1 h-px bg-light-outline-variant dark:bg-white/[0.08]" />

                            <div className="px-3 py-2">
                              <p className="mb-2 font-label text-[10px] font-semibold uppercase tracking-[0.12em] text-light-on-surface-variant dark:text-on-surface-variant">Language</p>
                              <LanguageSwitcher variant="segmented" />
                            </div>

                            <div className="px-3 py-2">
                              <p className="mb-2 font-label text-[10px] font-semibold uppercase tracking-[0.12em] text-light-on-surface-variant dark:text-on-surface-variant">Theme</p>
                              {renderThemeButtons(false, 'header-profile')}
                            </div>

                            <div className="my-1 h-px bg-light-outline-variant dark:bg-white/[0.08]" />

                            <button
                              type="button"
                              onClick={async () => { setProfileMenuOpen(false); await supabaseSignOut(); }}
                              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-light-on-surface transition-colors hover:bg-light-surface-container dark:text-on-surface dark:hover:bg-white/[0.06]"
                            >
                              <LogOut className="h-4 w-4 text-light-on-surface-variant dark:text-on-surface-variant" />
                              <span>Sign out</span>
                            </button>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  ) : (
                    <Link
                      href="/login"
                      className="inline-flex h-9 items-center gap-2 rounded-full border border-light-outline/80 bg-light-surface/70 px-3 font-label text-[11px] font-semibold uppercase tracking-[0.07em] text-light-on-surface transition-colors hover:border-light-accent-text/45 dark:border-white/[0.09] dark:bg-white/[0.04] dark:text-on-surface dark:hover:border-accent/45 sm:h-10 sm:px-4"
                    >
                      <LogIn className="h-4 w-4" />
                      <span className="hidden sm:inline">Sign in</span>
                    </Link>
                  )}
                </div>
              </div>

              {/* Mobile inline search */}
              <AnimatePresence>
                {searchOpen && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
                    className="overflow-hidden border-t border-light-outline-variant/80 dark:border-white/[0.07] lg:hidden"
                  >
                    <div ref={searchMobileRef} className="p-3 sm:p-4">
                      <form onSubmit={handleSearchSubmit} className="relative">
                        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant dark:text-on-surface-variant" />
                        <input
                          ref={searchMobileInputRef}
                          type="search"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder={t('nav.searchPlaceholder')}
                          aria-label={t('nav.searchArchive')}
                          className="h-11 w-full rounded-full border border-light-outline/80 bg-light-surface-container/75 pl-10 pr-4 font-body text-sm text-light-on-surface outline-none placeholder:text-light-on-surface-variant/70 focus:border-light-accent-text/50 dark:border-white/10 dark:bg-white/[0.05] dark:text-on-surface dark:focus:border-accent/45"
                        />
                      </form>
                      <div className="mt-3 max-h-[50vh] overflow-y-auto">
                        <div className="flex flex-wrap gap-2 pb-3">
                          {SEARCH_QUICK_PATHS.slice(0,5).map((path) => {
                            const Icon = path.icon;
                            return (
                              <Link key={path.href} href={path.href} onClick={closeSearch} className="inline-flex items-center gap-1.5 rounded-full border border-light-outline bg-light-surface/70 px-3 py-1.5 font-label text-[10px] font-semibold uppercase tracking-[0.08em] text-light-on-surface dark:border-outline dark:bg-white/[0.035] dark:text-on-surface">
                                <Icon className="h-3.5 w-3.5" />
                                <NathLeeNameText>{t(path.labelKey)}</NathLeeNameText>
                              </Link>
                            );
                          })}
                        </div>
                        {searchWorkResults.map((work) => (
                          <button key={work.id} type="button" onClick={() => { closeSearch(); setActiveCreation(work); }} className="flex w-full items-center gap-3 rounded-2xl p-2 text-left hover:bg-light-surface-container dark:hover:bg-white/[0.05]">
                            <span className="min-w-0 flex-1">
                              <span className="block truncate font-title text-sm font-semibold text-light-on-surface dark:text-on-surface">{work.title}</span>
                              <span className="block truncate font-label text-[10px] font-semibold uppercase tracking-[0.1em] text-light-on-surface-variant dark:text-on-surface-variant">{work.categoryLabel} · @{work.creatorHandle}</span>
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>
      )}

      {/* Mobile / Tablet Navigation Sheet */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            key="mobile-nav"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
            className="fixed inset-0 z-[80] flex flex-col atmosphere-canvas text-light-on-background dark:text-on-background lg:hidden"
          >
            <div className="flex items-center justify-between border-b border-light-outline-variant px-5 py-4 dark:border-outline-variant">
              <BrandMark />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="nathlee-btn-icon"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5">
              <button
                type="button"
                onClick={openSearch}
                className="flex w-full items-center gap-3 rounded-2xl border border-light-outline bg-light-surface/70 px-4 py-3 text-left text-sm text-light-on-surface-variant shadow-sm backdrop-blur dark:border-outline dark:bg-white/[0.035] dark:text-on-surface-variant cursor-pointer"
              >
                <Search className="h-4 w-4 text-light-accent-text dark:text-accent" />
                <span className="flex-1">Search creators, reels, AUs, fan art…</span>
                <span className="rounded-full border border-light-outline px-2 py-0.5 font-label text-[10px] font-semibold uppercase tracking-wider dark:border-outline">
                  /
                </span>
              </button>

              <motion.nav
                aria-label="Mobile navigation"
                initial="hidden"
                animate="show"
                variants={{
                  hidden: {},
                  show: { transition: { staggerChildren: 0.045, delayChildren: 0.05 } },
                }}
                className="mt-6 flex flex-col"
              >
                {ALL_NAV.map((link, index) => {
                  const active = isActive(link.href);
                  return (
                    <motion.div
                      key={link.href}
                      variants={{
                        hidden: { opacity: 0, x: -14 },
                        show: { opacity: 1, x: 0, transition: { duration: 0.38, ease: EDITORIAL_EASE } },
                      }}
                    >
                      <Link
                        href={link.href}
                        onClick={() => setMobileMenuOpen(false)}
                        aria-current={active ? 'page' : undefined}
                        className={`group flex items-center gap-4 border-b border-light-outline-variant/70 py-3.5 dark:border-outline-variant/70 ${
                          active
                            ? 'text-light-accent-text dark:text-accent'
                            : 'text-light-on-surface dark:text-on-surface'
                        }`}
                      >
                        <span className="w-6 font-label text-[10px] font-semibold tabular-nums tracking-[0.1em] text-light-on-surface-variant/70 dark:text-on-surface-variant/70">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <span className="flex-1 font-display text-[30px] font-bold uppercase leading-none tracking-tight">
                          <NathLeeNameText>{t(link.labelKey)}</NathLeeNameText>
                        </span>
                        <ArrowUpRight
                          className={`h-5 w-5 shrink-0 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
                            active
                              ? 'text-light-accent-text dark:text-accent'
                              : 'text-light-on-surface-variant dark:text-on-surface-variant'
                          }`}
                        />
                      </Link>
                    </motion.div>
                  );
                })}
              </motion.nav>

              <div className="mt-6 flex items-center justify-between gap-3 rounded-2xl border border-light-outline-variant bg-light-surface/55 p-3 dark:border-outline-variant dark:bg-white/[0.025]">
                <span className="font-label text-[11px] font-semibold uppercase tracking-[0.12em] text-light-on-surface-variant dark:text-on-surface-variant">
                  {t('common.appearance')}
                </span>
                {renderThemeButtons(false, 'mobile-menu')}
              </div>

              <div className="mt-3 flex flex-col gap-2.5 rounded-2xl border border-light-outline-variant bg-light-surface/55 p-3 dark:border-outline-variant dark:bg-white/[0.025]">
                <span className="font-label text-[11px] font-semibold uppercase tracking-[0.12em] text-light-on-surface-variant dark:text-on-surface-variant">
                  {t('common.language')}
                </span>
                <LanguageSwitcher variant="segmented" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 border-t border-light-outline-variant px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 dark:border-outline-variant">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setSubmitModalOpen(true);
                }}
                className={`${primaryActionClass} h-12 px-4 text-[11px]`}
              >
                <PlusCircle className="h-4 w-4" />
                <span>{t('nav.submitWork')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setShelfOpen(true);
                }}
                className="nathlee-btn-secondary h-12 px-4 text-[11px]"
              >
                <Bookmark className="h-4 w-4" />
                <span>{t('nav.savedShelf')} ({savedIds.length})</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content with subtle route transition */}
      <main className={`flex-1 ${!isAdminRoute ? 'pb-20 lg:pb-0' : ''}`}>
        <PageTransition>{children}</PageTransition>
      </main>

      {/* Editorial Footer */}
      {!isAdminRoute && (
        <div className="pb-24 lg:pb-0">
          <footer className="relative mt-4 overflow-hidden border-t border-white/[0.07] bg-[#0A0A0A] text-white">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                backgroundImage: isMusicRoute
                  ? 'radial-gradient(ellipse 60% 70% at 8% 0%, rgba(75,96,67,0.22) 0%, transparent 65%), radial-gradient(ellipse 40% 50% at 92% 100%, rgba(244,114,182,0.12) 0%, transparent 70%)'
                  : 'radial-gradient(ellipse 60% 70% at 8% 0%, rgba(94,158,111,0.16) 0%, transparent 65%), radial-gradient(ellipse 40% 50% at 92% 100%, rgba(244,114,182,0.12) 0%, transparent 70%)',
              }}
            />
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 nathlee-grid-lines opacity-30" />
            <Ribbon
              className="pointer-events-none absolute -right-24 top-0 h-[380px] w-[380px] opacity-30"
              greenColor={isMusicRoute ? '#718568' : '#A5F3C4'}
            />

            <div className="relative nathlee-shell py-14 sm:py-16">
              <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-8">
                <div className="lg:col-span-5">
                  <BrandMark inverted variant="full" />
                  <p className="mt-5 max-w-md text-sm leading-relaxed text-white/60">
                    <NathLeeNameText>{t('footer.tagline')}</NathLeeNameText>
                  </p>
                  <div className="mt-6 flex flex-wrap gap-2">
                    {[t('footer.badge1'), t('footer.badge2'), t('footer.badge3')].map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 font-label text-[10px] font-semibold uppercase tracking-[0.12em] text-white/65"
                      >
                        <span className="h-1 w-1 rounded-full bg-accent" />
                        <NathLeeNameText>{tag}</NathLeeNameText>
                      </span>
                    ))}
                  </div>
                  <p className="mt-5 max-w-md text-[11px] leading-relaxed text-white/35">
                    <NathLeeNameText>{t('footer.disclaimer')}</NathLeeNameText>{' '}
                    <Link href="/guidelines" className="underline underline-offset-2 hover:text-white/70">
                      {t('footer.seeGuidelines')}
                    </Link>
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:col-span-7">
                  <div>
                    <h2 className="font-label text-[10px] font-semibold uppercase tracking-[0.18em] text-accent">
                      {t('footer.explore')}
                    </h2>
                    <ul className="mt-4 flex flex-col gap-2.5 text-sm text-white/65">
                      {[
                        { href: '/discover', label: t('footer.discoverArchive') },
                        { href: '/discover?platform=upload', label: t('footer.communityUploads') },
                        { href: '/creators', label: t('nav.creators') },
                        { href: '/music', label: t('footer.musicIndex') },
                        { href: '/playground', label: t('footer.playground') },
                        { href: '/cafe', label: t('footer.cafe') },
                      ].map((item) => (
                        <li key={item.href}>
                          <Link href={item.href} className="transition-colors hover:text-white">
                            <NathLeeNameText>{item.label}</NathLeeNameText>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h2 className={`font-label text-[10px] font-semibold uppercase tracking-[0.18em] ${footerGreenHeading}`}>
                      {t('footer.universe')}
                    </h2>
                    <ul className="mt-4 flex flex-col gap-2.5 text-sm text-white/65">
                      {[
                        { href: '/about', label: t('footer.aboutNathlee') },
                        { href: '/admin', label: t('nav.admin') },
                      ].map((item) => (
                        <li key={item.href}>
                          <Link href={item.href} className="transition-colors hover:text-white">
                            <NathLeeNameText>{item.label}</NathLeeNameText>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="col-span-2 sm:col-span-1">
                    <h2 className="font-label text-[10px] font-semibold uppercase tracking-[0.18em] text-accent">
                      {t('footer.takePart')}
                    </h2>
                    <ul className="mt-4 flex flex-col gap-2.5 text-sm text-white/65">
                      <li>
                        <button
                          type="button"
                          onClick={() => setSubmitModalOpen(true)}
                          className="text-left transition-colors hover:text-white cursor-pointer"
                        >
                          {t('footer.submitCreation')}
                        </button>
                      </li>
                      <li>
                        <button
                          type="button"
                          onClick={() => setClaimModalOpen(true)}
                          className="text-left transition-colors hover:text-white cursor-pointer"
                        >
                          {t('footer.claimProfile')}
                        </button>
                      </li>
                      <li>
                        <button
                          type="button"
                          onClick={() => setShelfOpen(true)}
                          className="text-left transition-colors hover:text-white cursor-pointer"
                        >
                          {t('footer.openSavedShelf')}
                        </button>
                      </li>
                      <li>
                        <button
                          type="button"
                          onClick={scrollToTop}
                          className="inline-flex items-center gap-1.5 text-left transition-colors hover:text-white cursor-pointer"
                        >
                          {t('common.backToTop')}
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    </ul>
                  </div>

                  <div>
                    <h2 className={`font-label text-[10px] font-semibold uppercase tracking-[0.18em] ${footerGreenHeading}`}>
                      {t('footer.legal')}
                    </h2>
                    <ul className="mt-4 flex flex-col gap-2.5 text-sm text-white/65">
                      {[
                        { href: '/guidelines', label: t('footer.guidelines') },
                        { href: '/terms', label: t('footer.terms') },
                        { href: '/privacy', label: t('footer.privacy') },
                        { href: '/cookies', label: t('footer.cookies') },
                      ].map((item) => (
                        <li key={item.href}>
                          <Link href={item.href} className="transition-colors hover:text-white">
                            {item.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-white/10 pt-6 font-label text-[10px] font-semibold uppercase tracking-[0.14em] text-white/40 sm:flex-row sm:items-center">
                <span><NathLeeNameText>{t('footer.copyright')}</NathLeeNameText></span>
                <span className="inline-flex items-center gap-2">
                  <Sparkles className="h-3 w-3 text-accent" />
                  <NathLeeNameText>{t('footer.motto')}</NathLeeNameText>
                </span>
              </div>
            </div>
          </footer>
        </div>
      )}

      {/* Floating iOS-style Bottom Dock */}
      {!isAdminRoute && (
        <nav
          aria-label="Bottom navigation"
          className="fixed bottom-3 left-1/2 z-50 w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2 rounded-[26px] border border-light-outline/80 bg-light-surface/86 px-2 pb-[max(0.4rem,env(safe-area-inset-bottom))] pt-1.5 shadow-[0_22px_55px_-20px_rgba(0,0,0,0.35)] backdrop-blur-2xl dark:border-white/[0.1] dark:bg-[#111111]/90 lg:hidden"
        >
          <div className="grid grid-cols-5 items-end">
            {DOCK_ITEMS.map((item) => {
              const active = isActive(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`flex flex-col items-center gap-1 rounded-2xl py-1.5 transition-colors ${
                    active
                      ? 'text-light-accent-text dark:text-accent'
                      : 'text-light-on-surface-variant dark:text-on-surface-variant'
                  }`}
                >
                  <span className="relative grid h-7 w-12 place-items-center">
                    {active && (
                      <motion.span
                        layoutId="dock-active-pill"
                        transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
                        className="absolute inset-0 rounded-full bg-light-accent-text/10 dark:bg-accent/15"
                      />
                    )}
                    <Icon className="relative z-10 h-[19px] w-[19px]" strokeWidth={active ? 2.4 : 2} />
                  </span>
                  <span className="font-label text-[10px] font-semibold uppercase tracking-[0.06em]">
                    <NathLeeNameText>{t(item.labelKey)}</NathLeeNameText>
                  </span>
                </Link>
              );
            })}

            <button
              type="button"
              onClick={() => setSubmitModalOpen(true)}
              className="group relative flex flex-col items-center gap-1 cursor-pointer"
            >
              <span
                className={`-mt-5 grid h-12 w-12 place-items-center rounded-full ring-4 ring-light-background transition-all duration-200 active:scale-95 dark:ring-[#0D0D0D] ${
                  isMusicRoute
                    ? 'bg-gradient-to-b from-[#718568] to-[#4B6043] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_10px_22px_-8px_rgba(75,96,67,0.7)]'
                    : 'bg-[#2F6B45] text-white shadow-[0_10px_22px_-8px_rgba(47,107,69,0.6)] group-hover:bg-[#F472B6] group-hover:text-[#0D0D0D]'
                }`}
              >
                <Plus className="h-5 w-5" strokeWidth={2.6} />
              </span>
              <span className="font-label text-[10px] font-semibold uppercase tracking-[0.06em] text-light-on-surface-variant dark:text-on-surface-variant">
                Submit
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShelfOpen(true)}
              className={`relative flex flex-col items-center gap-1 rounded-2xl py-1.5 transition-colors cursor-pointer ${
                shelfOpen
                  ? 'text-light-accent-text dark:text-accent'
                  : 'text-light-on-surface-variant dark:text-on-surface-variant'
              }`}
            >
              <span className="relative grid h-7 w-12 place-items-center">
                {shelfOpen && (
                  <motion.span
                    layoutId="dock-active-pill"
                    transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
                    className="absolute inset-0 rounded-full bg-light-accent-text/10 dark:bg-accent/15"
                  />
                )}
                {savedIds.length > 0 ? (
                  <Bookmark className="relative z-10 h-[19px] w-[19px]" />
                ) : (
                  <Sparkles className="relative z-10 h-[19px] w-[19px]" />
                )}
                {savedIds.length > 0 && (
                  <span className="absolute -right-0.5 -top-1 z-20 grid h-4 min-w-4 place-items-center rounded-full bg-light-accent-text px-1 font-label text-[9px] font-bold leading-none text-white tabular-nums dark:bg-accent dark:text-on-accent">
                    {savedIds.length}
                  </span>
                )}
              </span>
              <span className="font-label text-[10px] font-semibold uppercase tracking-[0.06em]">
                Shelf
              </span>
            </button>
          </div>
        </nav>
      )}

      <UniverseOverlays />
      <PersistentCafePlayer />
      </ImagePreviewProvider>
      </CafePlayerProvider>
    </MotionConfig>
  );
}
