import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  FileText,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useNarration } from '../../context/NarrationContext';

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function NarrationDock() {
  const {
    activeChapter,
    isLoading,
    isPlaying,
    isPaused,
    isMuted,
    volume,
    currentTime,
    duration,
    activeSentenceIndex,
    voiceId,
    voices,
    providerLabel,
    error,
    dockOpen,
    transcriptOpen,
    setDockOpen,
    setTranscriptOpen,
    setVoiceId,
    playChapter,
    togglePlayPause,
    replayChapter,
    seekToFraction,
    toggleMute,
    setVolume,
    stop,
    clearError,
  } = useNarration();

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  if (!dockOpen) {
    return (
      <div className="fixed bottom-5 right-5 z-40">
        <button
          type="button"
          onClick={() => setDockOpen(true)}
          className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#F5F1E8]/22 bg-[#11100E]/92 px-4 py-2.5 text-xs font-medium text-[#F5F1E8] shadow-lg transition hover:border-[#D95F24] hover:text-[#F5F1E8]"
        >
          <Volume2 className="h-3.5 w-3.5 text-[#D95F24]" />
          <span>Narration</span>
        </button>
      </div>
    );
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex flex-col items-center px-3 sm:bottom-5">
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.18 }}
            className="pointer-events-auto mb-2 flex w-full max-w-[780px] items-center justify-between gap-3 rounded-xl border border-[#D95F24]/50 bg-[#1B1410]/96 px-4 py-2.5 text-xs text-[#F5E6DC] shadow-xl"
          >
            <div className="flex min-w-0 items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-[#D95F24]" />
              <span className="truncate">{error}</span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => void playChapter(activeChapter.id, Math.max(0, activeSentenceIndex))}
                className="cursor-pointer rounded-full border border-[#D95F24]/60 px-2.5 py-1 text-[11px] font-medium text-[#F5F1E8] transition hover:bg-[#D95F24]"
              >
                Retry
              </button>
              <button
                type="button"
                onClick={clearError}
                aria-label="Dismiss voice error"
                className="cursor-pointer rounded-full p-1 text-[#C9C1B4] transition hover:text-[#F5F1E8]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {transcriptOpen && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.22 }}
            className="pointer-events-auto mb-2.5 w-full max-w-[720px] rounded-xl border border-[#F5F1E8]/18 bg-[#11100E]/96 p-5 text-[#F5F1E8] shadow-2xl"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3 border-b border-[#F5F1E8]/12 pb-3">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#D95F24]">
                  {activeChapter.code === 'Intro' ? 'Introduction' : `Chapter ${activeChapter.code}`} · Transcript
                </div>
                <div className="font-display text-base font-normal text-[#F5F1E8]">
                  {activeChapter.title}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center rounded-full border border-[#F5F1E8]/15 bg-[#1B1915] p-0.5">
                  {voices.map((v) => {
                    const selected = v.id === voiceId;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setVoiceId(v.id)}
                        title={v.description}
                        className={`cursor-pointer rounded-full px-2.5 py-1 text-[10.5px] font-medium whitespace-nowrap transition ${
                          selected
                            ? 'bg-[#D95F24] text-[#F5F1E8]'
                            : 'text-[#C9C1B4] hover:text-[#F5F1E8]'
                        }`}
                      >
                        {v.shortLabel}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => setTranscriptOpen(false)}
                  aria-label="Close transcript"
                  className="cursor-pointer rounded-md p-1.5 text-[#C9C1B4] transition hover:bg-[#24211C] hover:text-[#F5F1E8]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="space-y-2 text-sm leading-relaxed">
              {activeChapter.sentences.map((sentence, idx) => {
                const active = idx === activeSentenceIndex;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => void playChapter(activeChapter.id, idx)}
                    className={`block w-full cursor-pointer rounded-md px-2.5 py-1.5 text-left transition ${
                      active
                        ? 'bg-[#D95F24]/20 text-[#F5F1E8]'
                        : 'text-[#C9C1B4] hover:bg-[#1B1915] hover:text-[#F5F1E8]'
                    }`}
                  >
                    {sentence}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Solid high-contrast floating narration control bar (no backdrop-filter over WebGL) */}
      <div className="pointer-events-auto relative w-full max-w-[780px] overflow-hidden rounded-full border border-[#F5F1E8]/18 bg-[#11100E]/95 px-3 py-2 text-[#F5F1E8] shadow-2xl sm:px-4">
        {/* Subtle clickable playback progress rail */}
        {duration > 0 && (
          <button
            type="button"
            aria-label="Seek narration position"
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              seekToFraction((e.clientX - rect.left) / Math.max(1, rect.width));
            }}
            className="absolute inset-x-4 bottom-0 h-[3px] cursor-pointer overflow-hidden rounded-full bg-[#F5F1E8]/12"
          >
            <span
              className="block h-full bg-[#D95F24] transition-[width] duration-150"
              style={{ width: `${progressPct}%` }}
            />
          </button>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:flex-nowrap">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={togglePlayPause}
              aria-label={isLoading ? 'Cancel loading narration' : isPlaying ? 'Pause narration' : 'Play narration'}
              className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#D95F24] text-[#F5F1E8] transition hover:bg-[#B84D1B]"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : isPlaying ? (
                <Pause className="h-4 w-4" />
              ) : (
                <Play className="ml-0.5 h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={replayChapter}
              aria-label="Replay chapter narration"
              title="Replay chapter"
              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#C9C1B4] transition hover:bg-[#24211C] hover:text-[#F5F1E8]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2 truncate text-[12px] font-medium text-[#F5F1E8]">
                <span className="truncate">
                  {activeChapter.code === 'Intro' ? 'Intro' : `Ch. ${activeChapter.code}`} · {activeChapter.shortLabel}
                </span>
                {duration > 0 && (
                  <span className="hidden shrink-0 font-mono text-[10px] tabular-nums text-[#C9C1B4]/80 sm:inline">
                    {formatTime(currentTime)} / {formatTime(duration)}
                  </span>
                )}
              </div>
              <div className="truncate text-[11px] text-[#C9C1B4]">
                {isLoading
                  ? 'Preparing studio voice…'
                  : isPlaying
                  ? providerLabel
                  : isPaused
                  ? 'Paused'
                  : 'Listen with studio narrator'}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* Quick narrator persona switcher on wider screens */}
            <div className="hidden items-center rounded-full border border-[#F5F1E8]/14 bg-[#1B1915] p-0.5 md:flex">
              {voices.map((v) => {
                const selected = v.id === voiceId;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setVoiceId(v.id)}
                    title={`${v.label} — ${v.description}`}
                    className={`cursor-pointer rounded-full px-2.5 py-1 text-[10.5px] font-medium whitespace-nowrap transition ${
                      selected
                        ? 'bg-[#F5F1E8]/16 text-[#F5F1E8]'
                        : 'text-[#C9C1B4]/80 hover:text-[#F5F1E8]'
                    }`}
                  >
                    {v.shortLabel}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted ? 'Unmute narration' : 'Mute narration'}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#C9C1B4] transition hover:bg-[#24211C] hover:text-[#F5F1E8]"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </button>

            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={isMuted ? 0 : volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              aria-label="Narration volume"
              className="narration-slider hidden w-16 lg:block"
            />

            <button
              type="button"
              onClick={() => setTranscriptOpen(!transcriptOpen)}
              aria-expanded={transcriptOpen}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11.5px] font-medium whitespace-nowrap transition ${
                transcriptOpen
                  ? 'border-[#D95F24] bg-[#D95F24]/18 text-[#F5F1E8]'
                  : 'border-[#F5F1E8]/18 text-[#C9C1B4] hover:border-[#F5F1E8]/40 hover:text-[#F5F1E8]'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Transcript</span>
            </button>

            <button
              type="button"
              onClick={() => {
                stop();
                setTranscriptOpen(false);
                setDockOpen(false);
              }}
              aria-label="Turn narration off"
              title="Turn narration off"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#C9C1B4] transition hover:bg-[#24211C] hover:text-[#F5F1E8]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
