import {useState} from 'react';
import {Check, Copy, Dices} from 'lucide-react';
import {copyText} from './types';

const WORD_ADJECTIVES = [
  'Quiet',
  'Kinetic',
  'Luminous',
  'Tactile',
  'Crisp',
  'Fluid',
  'Modular',
  'Velvet',
  'Balanced',
  'Lucid',
  'Minimal',
  'Nordic',
] as const;

const WORD_NOUNS = [
  'Grid',
  'Prism',
  'Canvas',
  'Horizon',
  'Vector',
  'Pulse',
  'Surface',
  'Frame',
  'Motion',
  'Orbit',
  'Compass',
  'Studio',
] as const;

export interface ToyToolsState {
  word: string;
  history: string[];
}

interface ToyToolsLabProps {
  state: ToyToolsState;
  onChange: (updater: (prev: ToyToolsState) => ToyToolsState) => void;
  layout?: 'focused' | 'grid';
}

export function ToyToolsLab({
  state,
  onChange,
  layout = 'focused',
}: ToyToolsLabProps) {
  const [copied, setCopied] = useState(false);

  const generateWord = () => {
    const adj = WORD_ADJECTIVES[Math.floor(Math.random() * WORD_ADJECTIVES.length)];
    const noun = WORD_NOUNS[Math.floor(Math.random() * WORD_NOUNS.length)];
    const nextWord = `${adj} ${noun}`;
    onChange((prev) => ({
      word: nextWord,
      history: [prev.word, ...prev.history].slice(0, 2),
    }));
  };

  const handleCopyWord = async () => {
    const ok = await copyText(state.word);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    }
  };

  const isFocused = layout === 'focused';

  return (
    <article
      className={`flex min-w-0 flex-col justify-between rounded-2xl border border-[#dfe4ec] bg-white shadow-[0_2px_16px_rgba(15,36,71,0.03)] transition-colors duration-200 hover:border-[#28018a]/35 ${
        isFocused ? 'p-5 sm:p-8' : 'p-6'
      }`}
    >
      <div className={isFocused ? 'grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8' : 'space-y-4'}>
        {/* Output stage */}
        <div className={isFocused ? 'lg:col-span-7' : ''}>
          {!isFocused && (
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <span className="font-mono text-[11px] font-semibold text-[#28018a] tabular-nums">
                  06 · Micro Utility
                </span>
                <h3 className="mt-0.5 font-[var(--font-display)] text-lg font-semibold text-[#0f2447]">
                  Toy Tools
                </h3>
              </div>
              <Dices className="h-4 w-4 shrink-0 text-[#28018a]" strokeWidth={1.75} />
            </div>
          )}

          <div
            className={`playground-stage-grid flex flex-col justify-between rounded-xl border border-[#dfe4ec] bg-[#f7f8fa] text-center ${
              isFocused ? 'min-h-[220px] p-6 sm:min-h-[260px] sm:p-7' : 'min-h-[140px] px-4 py-5'
            }`}
          >
            <div className="flex items-center justify-between text-[11px] font-medium text-[#4b5565]">
              <span>Name spark generator</span>
              <span className="font-mono tabular-nums">
                {WORD_ADJECTIVES.length * WORD_NOUNS.length} combinations
              </span>
            </div>

            <div className="my-auto py-4">
              <span
                className={`block font-[var(--font-display)] font-bold tracking-tight text-[#0f2447] ${
                  isFocused ? 'text-3xl sm:text-4xl' : 'text-2xl'
                }`}
              >
                {state.word}
              </span>
              <p className="mt-2.5 text-xs text-[#4b5565]">
                Previous: {state.history.join(' · ')}
              </p>
            </div>

            <div className="border-t border-[#dfe4ec]/80 pt-2.5 text-[11px] text-[#4b5565]">
              Click a previous phrase in the panel or copy directly
            </div>
          </div>
        </div>

        {/* Control bay */}
        <div className={isFocused ? 'flex flex-col justify-between lg:col-span-5' : ''}>
          <div>
            {isFocused && (
              <div className="mb-5 border-b border-[#eef1f5] pb-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-[#28018a] tabular-nums">
                    Experiment 06 · Micro Utility
                  </span>
                  <Dices className="h-4 w-4 text-[#28018a]" strokeWidth={1.75} />
                </div>
                <h3 className="mt-1.5 font-[var(--font-display)] text-xl font-bold text-[#0f2447]">
                  Toy Tools
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[#4b5565]">
                  Playful random idea &amp; project name generator for quick sparks.
                </p>
              </div>
            )}

            {!isFocused && (
              <p className="mb-3 text-sm leading-relaxed text-[#4b5565]">
                Playful random idea &amp; project name generator for quick sparks.
              </p>
            )}

            <div>
              <span className="mb-2 block text-xs font-medium text-[#4b5565]">
                Recent sparks
              </span>
              <div className="divide-y divide-[#eef1f5] rounded-xl border border-[#eef1f5] bg-[#f7f8fa]">
                {state.history.map((item, idx) => (
                  <button
                    key={`${item}-${idx}`}
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        word: item,
                        history: [prev.word, ...prev.history.filter((_, i) => i !== idx)].slice(0, 2),
                      }))
                    }
                    className="flex w-full cursor-pointer items-center justify-between px-3.5 py-2.5 text-left text-xs font-medium text-[#0f2447] transition-colors hover:text-[#28018a]"
                  >
                    <span>{item}</span>
                    <span className="font-mono text-[11px] text-[#4b5565]">Restore</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-5 flex items-center gap-2 border-t border-[#eef1f5] pt-4">
            <button
              type="button"
              onClick={generateWord}
              className="inline-flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-[11px] bg-[#28018a] px-4 py-2 text-xs font-medium whitespace-nowrap text-white transition-colors duration-200 hover:bg-[#1e016b]"
            >
              <Dices className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Generate Word</span>
            </button>
            <button
              type="button"
              onClick={handleCopyWord}
              aria-label="Copy generated word"
              className="inline-flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-[11px] border border-[#dfe4ec] bg-[#f7f8fa] px-3.5 py-2 text-xs font-medium whitespace-nowrap text-[#0f2447] transition-colors duration-200 hover:border-[#28018a] hover:bg-[#28018a] hover:text-white"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
