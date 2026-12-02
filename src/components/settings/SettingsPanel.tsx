import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getSave, updateSave, useGame } from '../../game/core/GameState';
import { Panel, Button, Segmented } from '../common/ui';
import { onSettingsChanged, resetProgress, quitToTitle, importSave, toggleAutoDayCycle, cycleTimeOfDay } from '../../game/core/GameManager';
import { saveService } from '../../services/saveService';
import { saveNow, getLastSavedAt } from '../../game/core/autosave';
import { evaluateDayNight } from '../../three/lighting/dayNight';
import type { Settings } from '../../types/save';
import { Settings as Cog, Download, Upload, Save, RotateCcw, LogOut, Volume2, Monitor, Gamepad2, Sun } from 'lucide-react';

export function SettingsPanel() {
  const nav = useNavigate();
  const st = useGame((s) => s.save.settings);
  const autoDayCycle = useGame((s) => s.save.autoDayCycle);
  const timeOfDay = useGame((s) => s.save.world.timeOfDay);
  const dn = evaluateDayNight(timeOfDay);
  const [confirmReset, setConfirmReset] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => {
    updateSave((s) => {
      s.settings[k] = v;
    });
    onSettingsChanged();
  };
  const exportSave = () => {
    saveNow();
    const blob = new Blob([saveService.exportString(getSave())], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `oddlings-save-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    setMsg('Save exported.');
  };
  const onImport = async (f: File) => {
    const text = await f.text();
    const r = saveService.importString(text);
    if (!r.ok) {
      setMsg(`Import failed: ${r.errors.join(' ')}`);
      return;
    }
    importSave(r.save);
    setMsg('Save imported!');
    nav('/play');
  };
  const last = getLastSavedAt();
  return (
    <Panel title="Settings" icon={<Cog size={22} />} onClose={() => nav('/play')} wide>
      <div className="settings">
        <section>
          <h4><Volume2 size={16} /> Audio</h4>
          {(['master', 'music', 'ambience', 'sfx'] as const).map((k) => (
            <label key={k} className="slider">
              <span>{k === 'sfx' ? 'Sound effects' : k[0].toUpperCase() + k.slice(1)}</span>
              <input type="range" min={0} max={1} step={0.05} value={st[k]} onChange={(e) => set(k, Number(e.target.value))} />
              <em>{Math.round(st[k] * 100)}</em>
            </label>
          ))}
        </section>
        <section>
          <h4><Monitor size={16} /> Graphics</h4>
          <Segmented<Settings['quality']>
            value={st.quality}
            onChange={(v) => set('quality', v)}
            options={[
              { value: 'auto', label: 'Auto' },
              { value: 'low', label: 'Low' },
              { value: 'medium', label: 'Medium' },
              { value: 'high', label: 'High' },
            ]}
          />
          <label className="toggle">
            <input type="checkbox" checked={st.paintFinish !== false} onChange={(e) => set('paintFinish', e.target.checked)} />
            <span>Painted finish — brush filter and ink lines (P)</span>
          </label>
          <h4><Sun size={16} /> Time of day</h4>
          <Segmented<Settings['timeOfDay']>
            value={st.timeOfDay ?? 'auto'}
            onChange={(v) => set('timeOfDay', v)}
            options={[
              { value: 'auto', label: 'Passing' },
              { value: 'morning', label: 'Morning' },
              { value: 'noon', label: 'Noon' },
              { value: 'afternoon', label: 'Afternoon' },
              { value: 'golden', label: 'Golden hour' },
              { value: 'sunset', label: 'Sunset' },
            ]}
          />
          <label className="toggle">
            <input type="checkbox" checked={autoDayCycle} onChange={toggleAutoDayCycle} />
            <span>Automatic Day/Night cycle</span>
          </label>
          <div className="btn-row">
            <Button variant="soft" size="sm" icon={<Sun size={15} />} onClick={cycleTimeOfDay}>
              Light: {dn.label}
            </Button>
          </div>
          <h4><Gamepad2 size={16} /> Controls</h4>
          <label className="toggle">
            <input type="checkbox" checked={st.clickToMove} onChange={(e) => set('clickToMove', e.target.checked)} />
            <span>Click / tap the ground to move</span>
          </label>
          <label className="toggle">
            <input type="checkbox" checked={st.invertCamera} onChange={(e) => set('invertCamera', e.target.checked)} />
            <span>Invert camera drag</span>
          </label>
          <label className="toggle">
            <input type="checkbox" checked={st.showHints} onChange={(e) => set('showHints', e.target.checked)} />
            <span>Show hints and the guiding sparkle</span>
          </label>
          <ul className="controls-help">
            <li><kbd>W A S D</kbd> / arrows — move · <kbd>Shift</kbd> — scamper</li>
            <li><kbd>E</kbd> / <kbd>Space</kbd> — interact · <kbd>Esc</kbd> — close · <kbd>P</kbd> — painted finish</li>
            <li><kbd>E</kbd> / <kbd>Space</kbd> — interact · <kbd>P</kbd> / <kbd>Esc</kbd> — pause · <kbd>M</kbd> — mute</li>
            <li>Drag — turn camera · Scroll / pinch — zoom</li>
          </ul>
        </section>
        <section>
          <h4><Save size={16} /> Your adventure</h4>
          <p className="muted">Progress saves automatically after every important moment.{last ? ` Last saved ${new Date(last).toLocaleTimeString()}.` : ''}</p>
          <div className="btn-row">
            <Button variant="soft" icon={<Save size={16} />} onClick={() => setMsg(saveNow() ? 'Saved!' : 'Could not save (storage unavailable).')}>
              Save now
            </Button>
            <Button variant="soft" icon={<Download size={16} />} onClick={exportSave}>
              Export save
            </Button>
            <Button variant="soft" icon={<Upload size={16} />} onClick={() => file.current?.click()}>
              Import save
            </Button>
            <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && onImport(e.target.files[0])} />
          </div>
          <div className="btn-row">
            <Button variant="ghost" icon={<LogOut size={16} />} onClick={() => { quitToTitle(); nav('/title'); }}>
              Quit to title
            </Button>
            {!confirmReset ? (
              <Button variant="danger" icon={<RotateCcw size={16} />} onClick={() => setConfirmReset(true)}>
                Reset progress
              </Button>
            ) : (
              <div className="confirm">
                <span>Erase this adventure forever?</span>
                <Button variant="danger" size="sm" onClick={() => { resetProgress(); nav('/title'); }}>
                  Yes, erase
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setConfirmReset(false)}>
                  Keep it
                </Button>
              </div>
            )}
          </div>
          {msg && <p className="notice">{msg}</p>}
          <p className="muted credits">
            3D Assets: Enchanted Wilds Free Forest, Kenney Nature Kit (CC0 1.0), Shuriken Studio Sky Islands. Audio: original Web Audio synthesizer.
          </p>
        </section>
      </div>
    </Panel>
  );
}
