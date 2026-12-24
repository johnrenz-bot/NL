'use client';

import React, { useMemo, useState } from 'react';
import { Coffee, Flame, Lightbulb, Snowflake, Sparkles } from 'lucide-react';
import { CAFE_MENU_ITEMS, type CafeTempMood } from '@/lib/cafe/data';
import { useI18n } from '@/components/I18nContext';
import styles from '@/app/cafe/cafe.module.css';

type MenuFilter = 'all' | CafeTempMood;

export function TodaysCafeMenu() {
  const { locale, t } = useI18n();
  const [filter, setFilter] = useState<MenuFilter>('all');
  const [selectedId, setSelectedId] = useState<string>(CAFE_MENU_ITEMS[0].id);

  const visibleItems = useMemo(
    () => CAFE_MENU_ITEMS.filter((item) => filter === 'all' || item.temp === filter),
    [filter]
  );

  const selectedItem =
    visibleItems.find((item) => item.id === selectedId) ?? visibleItems[0] ?? CAFE_MENU_ITEMS[0];

  const filters: Array<{ id: MenuFilter; label: string; icon?: React.ComponentType<{ className?: string }> }> = [
    { id: 'all', label: t('cafe.menu.allTemps') },
    { id: 'hot', label: t('cafe.menu.hot'), icon: Flame },
    { id: 'iced', label: t('cafe.menu.iced'), icon: Snowflake },
  ];

  return (
    <section id="menu" className={`scroll-mt-24 ${styles.section} ${styles.sectionCream}`}>
      <div className="nathlee-shell">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className={styles.cafePill}>
              <Coffee className="h-3.5 w-3.5 text-[#C97A42]" aria-hidden="true" />
              {t('cafe.menu.eyebrow')}
            </span>
            <h2 className="mt-3 font-display text-4xl font-bold uppercase leading-[0.95] text-[#F7EFE5] sm:text-5xl">
              {t('cafe.menu.title')}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#E7D2BC] sm:text-[15px]">
              {t('cafe.menu.description')}
            </p>
          </div>

          <div
            role="tablist"
            aria-label={t('cafe.menu.title')}
            className="inline-flex flex-wrap items-center gap-1.5 rounded-full border border-[#D6C3AB]/70 bg-[#FAF4EB]/80 p-1 dark:border-[#4C3525] dark:bg-[#241912]"
          >
            {filters.map((item) => {
              const Icon = item.icon;
              const active = filter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setFilter(item.id);
                    const nextFirst = CAFE_MENU_ITEMS.find(
                      (m) => item.id === 'all' || m.temp === item.id
                    );
                    if (nextFirst) setSelectedId(nextFirst.id);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-label text-[10px] font-semibold uppercase tracking-[0.1em] transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#C97A42] text-[#FFFAF4]'
                      : 'text-[#785D48] hover:text-[#2C1D13] dark:text-[#C8B097] dark:hover:text-[#FAF2E6]'
                  }`}
                >
                  {Icon && <Icon className="h-3 w-3" aria-hidden="true" />}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Compact drink list */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-7">
            {visibleItems.map((drink) => {
              const active = selectedItem.id === drink.id;
              return (
                <button
                  key={drink.id}
                  type="button"
                  onClick={() => setSelectedId(drink.id)}
                  aria-pressed={active}
                  className={`group flex flex-col gap-2 rounded-[1.4rem] border p-4 text-left transition-all cursor-pointer ${
                    active
                      ? 'border-[#E8B989] bg-[#FFF9F2] shadow-[0_16px_34px_-22px_rgba(0,0,0,0.35)]'
                      : 'border-[#D6C3AB]/60 bg-[#FFF9F2]/80 hover:border-[#C97A42]/50 dark:border-[#4C3525] dark:bg-[#2A1E18]/85'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-label text-[9px] font-semibold uppercase tracking-[0.1em] text-white"
                      style={{ backgroundColor: drink.accentHex }}
                    >
                      {drink.temp === 'hot' ? (
                        <Flame className="h-2.5 w-2.5" aria-hidden="true" />
                      ) : (
                        <Snowflake className="h-2.5 w-2.5" aria-hidden="true" />
                      )}
                      <span>{drink.temp === 'hot' ? t('cafe.menu.hot') : t('cafe.menu.iced')}</span>
                    </span>
                    {drink.housePick && (
                      <span className="inline-flex items-center gap-1 font-label text-[9px] font-semibold uppercase tracking-[0.1em] text-[#C97A42] dark:text-[#E0965D]">
                        <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                        {t('cafe.menu.housePick')}
                      </span>
                    )}
                  </div>
                  <h3 className={`font-title text-base font-bold ${active ? "text-[#3D2A22]" : "text-[#3D2A22] dark:text-[#F7EFE5]"}`}>
                    {drink.name[locale]}
                  </h3>
                  <p className={`line-clamp-2 text-xs leading-relaxed ${active ? "text-[#6E5445]" : "text-[#785D48] dark:text-[#C8B097]"}`}>
                    {drink.description[locale]}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Highlighted brew card with coffee fact */}
          <div className={`${styles.cafeCard} flex flex-col justify-between gap-5 p-6 lg:col-span-5`}>
            <div>
              <div className="flex items-center justify-between gap-3">
                <span
                  className="grid h-11 w-11 place-items-center rounded-2xl text-white shadow-sm"
                  style={{ backgroundColor: selectedItem.accentHex }}
                >
                  {selectedItem.temp === 'hot' ? (
                    <Flame className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <Snowflake className="h-5 w-5" aria-hidden="true" />
                  )}
                </span>
                <span className="font-label text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8A6D54]">
                  {selectedItem.priceLabel}
                </span>
              </div>

              <h3 className="mt-4 font-display text-3xl font-bold uppercase leading-[0.98] text-[#3D2A22]">
                {selectedItem.name[locale]}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#6B4F3B]">
                {selectedItem.description[locale]}
              </p>

              <div className="mt-5 rounded-2xl border border-[#D6C3AB]/60 bg-[#FAF4EB]/80 p-4">
                <p className="font-label text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9E5624]">
                  {t('cafe.menu.noteLabel')}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#5C4332]">
                  {selectedItem.moodNote[locale]}
                </p>
              </div>

              <div className="mt-3 rounded-2xl border border-[#C97A42]/25 bg-[#C97A42]/10 p-4">
                <p className="inline-flex items-center gap-1.5 font-label text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9E5624]">
                  <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('cafe.menu.factLabel')}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#4A3222]">
                  {selectedItem.fact[locale]}
                </p>
              </div>
            </div>

            <p className="border-t border-[#D6C3AB]/45 pt-3 font-label text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8E735A]">
              {t('cafe.menu.curatedNote')}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
