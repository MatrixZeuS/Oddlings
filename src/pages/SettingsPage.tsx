import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MaterialIcon } from '../components/common/MaterialIcon';
import { TaskHeader } from '../components/navigation/TaskHeader';
import { useGame } from '../context/GameContext';
import { exportGameStateJson, parseAndValidateSaveImport } from '../services/saveService';

export const SettingsPage: React.FC = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const {
    state,
    renameHabitat,
    updateSettings,
    toggleMute,
    manualSave,
    importSaveState,
    resetAllData,
    showToast,
  } = useGame();

  const [habitatName, setHabitatName] = useState(state.habitat.name);
  const [confirmReset, setConfirmReset] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  const handleExport = () => {
    const json = exportGameStateJson(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `oddlings-save-day${Math.floor(state.gameTimeMinutes / 1440) + 1}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Save file exported!');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    try {
      const text = await file.text();
      const parsed = parseAndValidateSaveImport(text);
      if (!parsed) {
        setImportError('Invalid or corrupted Oddlings save file. Your current save was kept safe.');
        return;
      }
      await importSaveState(parsed);
      setHabitatName(parsed.habitat.name);
    } catch {
      setImportError('Could not read the selected file.');
    } finally {
      e.target.value = '';
    }
  };

  const soundOn = !state.settings.audio.muted;

  return (
    <div className="min-h-screen flex flex-col bg-surface pb-10">
      <TaskHeader
        title="Settings"
        icon="settings"
        iconBadgeClass="bg-lavender text-on-lavender"
        backTo="/game"
        maxWidthClass="max-w-4xl"
        rightSlot={
          <span className="rounded-full bg-mint text-on-mint px-3.5 py-1.5 font-label font-bold text-[12px]">
            Auto-Save On
          </span>
        }
      />

      <main className="flex-1 px-4 sm:px-6 pt-2">
        <div className="max-w-4xl mx-auto flex flex-col gap-4 pt-1">
          {/* Audio & Ambience */}
          <section className="rounded-2xl bg-surface-container-lowest border border-outline-variant p-5 sm:p-6 shadow-sm flex flex-col gap-4">
            <h2 className="font-headline font-bold text-[18px] text-on-surface">
              Audio &amp; Ambience
            </h2>

            <div className="flex items-center justify-between gap-4">
              <div>
                <span className="block font-title font-bold text-[16px] text-on-surface">
                  Sound Effects &amp; Chimes
                </span>
                <span className="block font-body text-[12px] text-on-surface-variant">
                  Creature chirps, pond ripples, and cozy meadow ambience
                </span>
              </div>
              <button
                type="button"
                onClick={toggleMute}
                aria-pressed={soundOn}
                aria-label="Toggle sound effects"
                className={`w-12 h-7 rounded-full p-1 transition-colors flex cursor-pointer shrink-0 ${
                  soundOn ? 'bg-primary justify-end' : 'bg-surface-container-high justify-start'
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-surface-container-lowest shadow-sm" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-outline-variant">
              {[
                { label: 'Master Volume', key: 'masterVolume' as const },
                { label: 'Creature & SFX', key: 'sfxVolume' as const },
                { label: 'Ambient Chimes', key: 'musicVolume' as const },
              ].map((item) => (
                <div
                  key={item.key}
                  className="bg-surface-container-low p-3.5 rounded-xl border border-outline-variant"
                >
                  <div className="flex justify-between font-label font-bold text-[12px] mb-1.5">
                    <label htmlFor={`vol-${item.key}`} className="text-on-surface">
                      {item.label}
                    </label>
                    <span className="tabular-nums text-on-surface-variant">
                      {Math.round(state.settings.audio[item.key] * 100)}%
                    </span>
                  </div>
                  <input
                    id={`vol-${item.key}`}
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={state.settings.audio[item.key]}
                    onChange={(e) =>
                      updateSettings({
                        audio: {
                          ...state.settings.audio,
                          [item.key]: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full accent-primary cursor-pointer"
                  />
                </div>
              ))}
            </div>
          </section>

          {/* Visuals & Camera */}
          <section className="rounded-2xl bg-surface-container-lowest border border-outline-variant p-5 sm:p-6 shadow-sm flex flex-col gap-4">
            <h2 className="font-headline font-bold text-[18px] text-on-surface">
              Visuals &amp; Camera
            </h2>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="block font-title font-bold text-[16px] text-on-surface">
                  Graphics Quality
                </span>
                <span className="block font-body text-[12px] text-on-surface-variant">
                  Adjust 3D lighting, soft shadows, and mobile battery performance
                </span>
              </div>
              <div className="inline-flex items-center gap-1 rounded-full bg-surface-container-low p-1">
                <button
                  type="button"
                  onClick={() => updateSettings({ graphicsQuality: 'low' })}
                  className={`rounded-full px-3.5 py-1.5 font-label font-bold text-[12px] cursor-pointer ${
                    state.settings.graphicsQuality === 'low'
                      ? 'bg-mint text-on-mint'
                      : 'text-on-surface-variant'
                  }`}
                >
                  Cozy Saver
                </button>
                <button
                  type="button"
                  onClick={() => updateSettings({ graphicsQuality: 'high' })}
                  className={`rounded-full px-3.5 py-1.5 font-label font-bold text-[12px] cursor-pointer ${
                    state.settings.graphicsQuality === 'high'
                      ? 'bg-mint text-on-mint'
                      : 'text-on-surface-variant'
                  }`}
                >
                  Cozy High
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 pt-3 border-t border-outline-variant">
              <div>
                <span className="block font-title font-bold text-[16px] text-on-surface">
                  Show Creature Nametags
                </span>
                <span className="block font-body text-[12px] text-on-surface-variant">
                  Display floating Oddling names in your 3D meadow
                </span>
              </div>
              <button
                type="button"
                onClick={() => updateSettings({ showNametags: !state.settings.showNametags })}
                aria-pressed={state.settings.showNametags}
                aria-label="Toggle creature nametags"
                className={`w-12 h-7 rounded-full p-1 transition-colors flex cursor-pointer shrink-0 ${
                  state.settings.showNametags
                    ? 'bg-primary justify-end'
                    : 'bg-surface-container-high justify-start'
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-surface-container-lowest shadow-sm" />
              </button>
            </div>
          </section>

          {/* Habitat Identity */}
          <section className="rounded-2xl bg-surface-container-lowest border border-outline-variant p-5 sm:p-6 shadow-sm flex flex-col gap-3">
            <h2 className="font-headline font-bold text-[18px] text-on-surface">
              Habitat Identity
            </h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                renameHabitat(habitatName);
                showToast('Habitat renamed!');
              }}
              className="flex flex-col sm:flex-row gap-2.5"
            >
              <input
                type="text"
                value={habitatName}
                onChange={(e) => setHabitatName(e.target.value)}
                aria-label="Habitat name"
                maxLength={32}
                className="flex-1 rounded-full bg-surface-container-low border border-outline-variant px-4 py-2.5 font-body text-[14px] text-on-surface focus:outline-none focus:border-primary"
              />
              <button
                type="submit"
                className="rounded-full bg-mint text-on-mint px-5 py-2.5 font-label font-bold text-[14px] hover:opacity-90 cursor-pointer"
              >
                Update Name
              </button>
            </form>
          </section>

          {/* Save Data & Reset */}
          <section className="rounded-2xl bg-surface-container-lowest border border-outline-variant p-5 sm:p-6 shadow-sm flex flex-col gap-4">
            <h2 className="font-headline font-bold text-[18px] text-on-surface">Save Data</h2>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="block font-title font-bold text-[16px] text-on-surface">
                  Meadow Save File
                </span>
                <span className="block font-body text-[12px] text-on-surface-variant">
                  Last saved {new Date(state.lastSavedAt).toLocaleString()} • {state.creatures.length}{' '}
                  Oddlings
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void manualSave()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-primary text-on-primary px-5 py-2.5 font-label font-bold text-[14px] shadow-sm hover:opacity-95 cursor-pointer"
                >
                  <MaterialIcon name="save" className="text-[16px]" />
                  <span>Save Data</span>
                </button>
                <button
                  type="button"
                  onClick={handleExport}
                  className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-low hover:bg-surface-container border border-outline-variant text-on-surface px-4 py-2.5 font-label font-bold text-[13px] cursor-pointer"
                >
                  <MaterialIcon name="download" className="text-[16px]" />
                  <span>Export</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-low hover:bg-surface-container border border-outline-variant text-on-surface px-4 py-2.5 font-label font-bold text-[13px] cursor-pointer"
                >
                  <MaterialIcon name="upload" className="text-[16px]" />
                  <span>Import</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportFile}
                  className="hidden"
                />
              </div>
            </div>

            {importError && (
              <p className="text-[12px] font-bold text-on-error-container bg-error-container rounded-xl px-3.5 py-2">
                {importError}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-outline-variant">
              <div>
                <span className="block font-title font-bold text-[16px] text-error">
                  Reset Game
                </span>
                <span className="block font-body text-[12px] text-on-surface-variant">
                  Start a fresh meadow from Day 1 (cannot be undone)
                </span>
              </div>

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-error-container text-on-error-container px-5 py-2.5 font-label font-bold text-[13px] cursor-pointer"
                >
                  <MaterialIcon name="delete_forever" className="text-[16px]" />
                  <span>Reset Game</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-full bg-surface-container-low border border-outline-variant text-on-surface px-4 py-2 font-label font-bold text-[12px] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await resetAllData();
                      setConfirmReset(false);
                      navigate('/');
                    }}
                    className="rounded-full bg-error text-on-error px-4 py-2 font-label font-bold text-[12px] cursor-pointer"
                  >
                    Confirm Reset
                  </button>
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
