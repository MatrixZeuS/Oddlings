import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useGame } from '../../context/GameContext';
import { MaterialIcon } from '../common/MaterialIcon';

type MainTab = 'habitat' | 'collection' | 'discover' | 'journal';

interface MainShellHeaderProps {
  activeTab: MainTab;
  showDesktop?: boolean;
}

export const MainShellHeader: React.FC<MainShellHeaderProps> = ({
  activeTab,
  showDesktop = true,
}) => {
  const navigate = useNavigate();
  const { state } = useGame();
  const [profileOpen, setProfileOpen] = useState(false);

  const navItems: Array<{
    id: MainTab;
    label: string;
    mobileLabel: string;
    icon: string;
    to: string;
  }> = [
    { id: 'habitat', label: 'My Habitat', mobileLabel: 'Habitat', icon: 'yard', to: '/game' },
    {
      id: 'collection',
      label: 'Creature Collection',
      mobileLabel: 'Oddlings',
      icon: 'cruelty_free',
      to: '/collection',
    },
    { id: 'discover', label: 'Discover', mobileLabel: 'Discover', icon: 'explore', to: '/discover' },
    { id: 'journal', label: 'Journal', mobileLabel: 'Journal', icon: 'menu_book', to: '/journal' },
  ];

  const unlockedCount = state.discoveries.length;

  return (
    <>
      {showDesktop && (
        <header className="hidden lg:block w-full px-6 pt-4 pb-2 z-30">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4 rounded-full bg-surface-container-lowest border border-outline-variant px-6 py-2 shadow-sm relative">
            {/* Brand Logo */}
            <Link
              to="/game"
              className="flex items-center gap-2 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-full pr-2"
            >
              <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-mint text-on-mint">
                <MaterialIcon name="potted_plant" filled className="text-[18px]" />
              </span>
              <span className="font-headline font-extrabold text-[18px] leading-none text-on-surface">
                Oddlings
              </span>
            </Link>

            {/* Primary Nav Links */}
            <nav aria-label="Main navigation" className="flex items-center gap-1">
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <Link
                    key={item.id}
                    to={item.to}
                    aria-current={isActive ? 'page' : undefined}
                    className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 transition-colors text-[14px] font-label font-bold ${
                      isActive
                        ? 'bg-mint text-on-mint'
                        : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
                    }`}
                  >
                    <MaterialIcon name={item.icon} filled={isActive} className="text-[16px]" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            {/* Utility Nav (Settings & Profile) */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => navigate('/breeding')}
                aria-label="Breeding Lab"
                title="Breeding & Evolution"
                className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-low text-on-surface hover:bg-soft-coral/40 px-3.5 py-2 text-[13px] font-label font-bold transition-colors cursor-pointer"
              >
                <MaterialIcon name="genetics" filled className="text-[16px] text-on-soft-coral" />
                <span>Breed</span>
              </button>

              <button
                type="button"
                onClick={() => navigate('/settings')}
                aria-label="Settings"
                className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container-low text-on-surface hover:bg-surface-container transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
              >
                <MaterialIcon name="settings" className="text-[18px]" />
              </button>

              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                aria-label="Player Profile"
                aria-expanded={profileOpen}
                className="inline-flex items-center gap-2 rounded-full bg-lavender text-on-lavender pl-1.5 pr-3.5 py-1.5 hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer"
              >
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-surface-container-lowest text-on-lavender">
                  <MaterialIcon name="face" filled className="text-[16px]" />
                </span>
                <span className="font-label font-bold text-[12px]">Profile</span>
              </button>
            </div>

            {/* Profile Popover */}
            {profileOpen && (
              <div
                role="dialog"
                aria-label="Keeper Profile"
                className="absolute right-4 top-16 z-40 w-72 rounded-2xl bg-surface-container-lowest border border-outline-variant p-4 shadow-lg"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-lavender text-on-lavender">
                      <MaterialIcon name="face" filled className="text-[18px]" />
                    </span>
                    <div>
                      <div className="font-headline font-bold text-[15px] text-on-surface">
                        Meadow Keeper
                      </div>
                      <div className="text-[12px] text-on-surface-variant">
                        {state.habitat.name}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setProfileOpen(false)}
                    aria-label="Close profile"
                    className="w-7 h-7 rounded-full hover:bg-surface-container-low inline-flex items-center justify-center text-on-surface-variant cursor-pointer"
                  >
                    <MaterialIcon name="close" className="text-[16px]" />
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center bg-surface-container-low rounded-xl p-2.5 mb-3">
                  <div>
                    <div className="font-headline font-extrabold text-[15px] text-on-surface tabular-nums">
                      {state.creatures.length}
                    </div>
                    <div className="text-[11px] font-bold text-on-surface-variant">Oddlings</div>
                  </div>
                  <div>
                    <div className="font-headline font-extrabold text-[15px] text-on-surface tabular-nums">
                      {unlockedCount}
                    </div>
                    <div className="text-[11px] font-bold text-on-surface-variant">Wonders</div>
                  </div>
                  <div>
                    <div className="font-headline font-extrabold text-[15px] text-on-surface tabular-nums">
                      {state.stats.totalBreedsCount}
                    </div>
                    <div className="text-[11px] font-bold text-on-surface-variant">Hatched</div>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/breeding');
                    }}
                    className="flex-1 rounded-full bg-lavender text-on-lavender py-2 font-label font-bold text-[12px] cursor-pointer"
                  >
                    Breeding Lab
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/settings');
                    }}
                    className="flex-1 rounded-full bg-surface-container-low text-on-surface py-2 font-label font-bold text-[12px] cursor-pointer"
                  >
                    Settings
                  </button>
                </div>
              </div>
            )}
          </div>
        </header>
      )}

      {/* Mobile Bottom Navigation Bar */}
      <div className="lg:hidden fixed inset-x-0 bottom-0 z-30 p-3 pointer-events-none">
        <nav
          aria-label="Mobile navigation"
          className="pointer-events-auto w-full rounded-full bg-surface-container-lowest border border-outline-variant px-2 py-1.5 shadow-md grid grid-cols-4 gap-1"
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <Link
                key={item.id}
                to={item.to}
                aria-current={isActive ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-full py-1.5 transition-colors ${
                  isActive ? 'bg-mint text-on-mint' : 'text-on-surface-variant'
                }`}
              >
                <MaterialIcon name={item.icon} filled={isActive} className="text-[18px]" />
                <span className="font-label font-bold text-[11px] leading-[14px]">
                  {item.mobileLabel}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>
    </>
  );
};
