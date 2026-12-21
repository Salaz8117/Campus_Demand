import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  Check,
  ChevronDown,
  FileText,
  Headphones,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useNarration } from '../../context/NarrationContext';
import {
  BlurMorphIcon,
  MICRO_FAST,
  RUBBER_SPRING,
  STATE_SNAP,
} from '../ui/MotionPrimitives';

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function NarrationDock() {
  const {
    chapters,
    activeChapter,
    playingChapterId,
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
    autoAdvance,
    setAutoAdvance,
    error,
    dockOpen,
    transcriptOpen,
    setDockOpen,
    setTranscriptOpen,
    setVoiceId,
    playChapter,
    togglePlayPause,
    replayChapter,
    prevChapter,
    nextChapter,
    seekToFraction,
    toggleMute,
    setVolume,
    stop,
    clearError,
  } = useNarration();

  const [edgeNudge, setEdgeNudge] = useState(0);
  const [voiceSavedId, setVoiceSavedId] = useState<string | null>(null);

  const chapterIndex = chapters.findIndex((c) => c.id === playingChapterId);
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  const triggerEdgeBounce = (direction: 'left' | 'right') => {
    setEdgeNudge(direction === 'left' ? 12 : -12);
    window.setTimeout(() => setEdgeNudge(0), 140);
  };

  const handlePrev = () => {
    if (!prevChapter()) triggerEdgeBounce('left');
  };

  const handleNext = () => {
    if (!nextChapter()) triggerEdgeBounce('right');
  };

  const handleSelectVoice = (id: typeof voiceId) => {
    setVoiceId(id);
    // Pause to confirm selection before settling back
    setVoiceSavedId(id);
    window.setTimeout(() => setVoiceSavedId((prev) => (prev === id ? null : prev)), 1100);
  };

  const statusText = isLoading
    ? 'Preparing studio voice…'
    : isPlaying
    ? providerLabel
    : isPaused
    ? 'Paused'
    : `${chapterIndex + 1} of ${chapters.length} · Ready`;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex flex-col items-center px-3 sm:bottom-5">
      {/* Error banner (only shown when a real server/playback error occurs) */}
      <AnimatePresence>
        {dockOpen && error && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={STATE_SNAP}
            className="pointer-events-auto mb-2 flex w-full max-w-[680px] items-center justify-between gap-3 rounded-2xl border border-[#D95F24]/50 bg-[#1B1410]/96 px-4 py-2.5 text-xs text-[#F5E6DC] shadow-xl"
          >
            <div className="flex min-w-0 items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-[#D95F24]" />
              <span className="truncate">{error}</span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <motion.button
                whileTap={{ scale: 0.95 }}
                transition={MICRO_FAST}
                type="button"
                onClick={() => void playChapter(playingChapterId, Math.max(0, activeSentenceIndex))}
                className="min-h-[34px] cursor-pointer rounded-full border border-[#D95F24]/60 px-3 text-[11px] font-medium text-[#F5F1E8] transition-colors hover:bg-[#D95F24]"
              >
                Retry
              </motion.button>
              <button
                type="button"
                onClick={clearError}
                aria-label="Dismiss voice error"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#C9C1B4] transition-colors hover:text-[#F5F1E8]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Single persistent shell that expands smoothly (expand the same element + rubber-band edge resistance) */}
      <motion.div
        layout
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.18}
        animate={{ x: edgeNudge }}
        transition={{ layout: STATE_SNAP, x: RUBBER_SPRING }}
        className={`pointer-events-auto relative overflow-hidden border border-[#F5F1E8]/18 bg-[#11100E]/96 text-[#F5F1E8] shadow-2xl ${
          !dockOpen
            ? 'rounded-full'
            : transcriptOpen
            ? 'w-full max-w-[680px] rounded-[24px]'
            : 'w-full max-w-[640px] rounded-full'
        }`}
      >
        {!dockOpen ? (
          <motion.button
            layout="position"
            whileTap={{ scale: 0.95 }}
            transition={MICRO_FAST}
            type="button"
            onClick={() => setDockOpen(true)}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 px-5 py-2.5 text-xs font-medium text-[#F5F1E8] transition-colors hover:text-[#D95F24]"
          >
            <BlurMorphIcon iconKey={isPlaying ? 'playing' : 'idle'}>
              <Headphones className={`h-4 w-4 ${isPlaying ? 'text-[#D95F24]' : 'text-[#D95F24]'}`} />
            </BlurMorphIcon>
            <span>Narration</span>
          </motion.button>
        ) : (
          <>
            {/* Expanded Transcript & Voice Controls — grows upward inside the exact same container */}
            <AnimatePresence initial={false}>
              {transcriptOpen && (
                <motion.div
                  key="transcript-panel"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={STATE_SNAP}
                  className="overflow-hidden border-b border-[#F5F1E8]/12"
                >
                  <div className="p-5 pb-4">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#D95F24]">
                          {activeChapter.code === 'Intro'
                            ? 'Introduction'
                            : `Chapter ${activeChapter.code}`}{' '}
                          · Transcript
                        </div>
                        <div className="font-display text-base font-normal text-[#F5F1E8]">
                          {activeChapter.title}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {/* Voice persona selector tucked neatly inside the drawer (Hick's Law) */}
                        <div className="flex items-center rounded-full border border-[#F5F1E8]/14 bg-[#1B1915] p-0.5">
                          {voices.map((v) => {
                            const selected = v.id === voiceId;
                            const confirmed = voiceSavedId === v.id;
                            return (
                              <button
                                key={v.id}
                                type="button"
                                onClick={() => handleSelectVoice(v.id)}
                                title={v.description}
                                className={`relative inline-flex min-h-[30px] cursor-pointer items-center gap-1 rounded-full px-3 text-[11px] font-medium whitespace-nowrap transition-opacity ${
                                  selected
                                    ? 'text-[#F5F1E8]'
                                    : 'text-[#C9C1B4]/65 hover:text-[#F5F1E8] hover:opacity-100'
                                }`}
                              >
                                {selected && (
                                  <motion.span
                                    layoutId="dock-voice-pill"
                                    transition={STATE_SNAP}
                                    className="absolute inset-0 rounded-full bg-[#D95F24]"
                                  />
                                )}
                                <span className="relative z-10 inline-flex items-center gap-1">
                                  {confirmed && (
                                    <Check className="h-3 w-3" />
                                  )}
                                  {v.shortLabel}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Focus-staged sentence transcript (dims inactive sentences while playing) */}
                    <div className="max-h-[210px] space-y-1.5 overflow-y-auto pr-1 text-sm leading-relaxed">
                      {activeChapter.sentences.map((sentence, idx) => {
                        const active = idx === activeSentenceIndex;
                        const hasHighlight = activeSentenceIndex >= 0;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => void playChapter(activeChapter.id, idx)}
                            className={`block w-full cursor-pointer rounded-lg px-3 py-2 text-left transition ${
                              active
                                ? 'bg-[#D95F24]/18 text-[#F5F1E8] opacity-100'
                                : hasHighlight
                                ? 'text-[#C9C1B4] opacity-50 hover:bg-[#1B1915] hover:text-[#F5F1E8] hover:opacity-100'
                                : 'text-[#C9C1B4] opacity-85 hover:bg-[#1B1915] hover:text-[#F5F1E8] hover:opacity-100'
                            }`}
                          >
                            {sentence}
                          </button>
                        );
                      })}
                    </div>

                    {/* Drawer footer: Auto-continue toggle + volume + replay */}
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#F5F1E8]/10 pt-3">
                      <button
                        type="button"
                        onClick={() => setAutoAdvance(!autoAdvance)}
                        className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-medium transition ${
                          autoAdvance
                            ? 'border-[#D95F24]/60 bg-[#D95F24]/14 text-[#F5F1E8]'
                            : 'border-[#F5F1E8]/16 text-[#C9C1B4] hover:text-[#F5F1E8]'
                        }`}
                      >
                        <BlurMorphIcon iconKey={autoAdvance ? 'auto-on' : 'auto-off'}>
                          {autoAdvance ? (
                            <Check className="h-3 w-3 text-[#D95F24]" />
                          ) : (
                            <RotateCcw className="h-3 w-3" />
                          )}
                        </BlurMorphIcon>
                        <span>Auto-continue chapters</span>
                      </button>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={replayChapter}
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#C9C1B4] transition hover:bg-[#24211C] hover:text-[#F5F1E8]"
                          title="Replay chapter"
                          aria-label="Replay chapter narration"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={toggleMute}
                          aria-label={isMuted ? 'Unmute narration' : 'Mute narration'}
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#C9C1B4] transition hover:bg-[#24211C] hover:text-[#F5F1E8]"
                        >
                          <BlurMorphIcon iconKey={isMuted || volume === 0 ? 'muted' : 'vol'}>
                            {isMuted || volume === 0 ? (
                              <VolumeX className="h-4 w-4" />
                            ) : (
                              <Volume2 className="h-4 w-4" />
                            )}
                          </BlurMorphIcon>
                        </button>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.05}
                          value={isMuted ? 0 : volume}
                          onPointerDown={(e) => e.stopPropagation()}
                          onChange={(e) => setVolume(parseFloat(e.target.value))}
                          aria-label="Narration volume"
                          className="narration-slider w-20"
                        />
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Primary focused control bar (Hick's Law + Fitts's Law) */}
            <motion.div
              layout="position"
              className="relative flex items-center justify-between gap-2 px-2.5 py-2 sm:px-3.5"
            >
              <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                <motion.button
                  whileTap={{ scale: 0.92 }}
                  transition={MICRO_FAST}
                  type="button"
                  onClick={handlePrev}
                  aria-label="Previous chapter"
                  title="Previous chapter"
                  className={`inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition ${
                    chapterIndex <= 0
                      ? 'text-[#C9C1B4]/35 hover:text-[#C9C1B4]/65'
                      : 'text-[#C9C1B4] hover:bg-[#24211C] hover:text-[#F5F1E8]'
                  }`}
                >
                  <SkipBack className="h-3.5 w-3.5" />
                </motion.button>

                {/* Primary Fitts's Law anchor: big, high-contrast 44x44 Play/Pause */}
                <motion.button
                  whileTap={{ scale: 0.92 }}
                  transition={MICRO_FAST}
                  type="button"
                  onClick={togglePlayPause}
                  aria-label={
                    isLoading
                      ? 'Cancel loading narration'
                      : isPlaying
                      ? 'Pause narration'
                      : 'Play narration'
                  }
                  className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#D95F24] text-[#F5F1E8] shadow-md transition-colors hover:bg-[#B84D1B]"
                >
                  <BlurMorphIcon iconKey={isLoading ? 'loading' : isPlaying ? 'pause' : 'play'}>
                    {isLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : isPlaying ? (
                      <Pause className="h-4 w-4" />
                    ) : (
                      <Play className="ml-0.5 h-4 w-4" />
                    )}
                  </BlurMorphIcon>
                </motion.button>

                <motion.button
                  whileTap={{ scale: 0.92 }}
                  transition={MICRO_FAST}
                  type="button"
                  onClick={handleNext}
                  aria-label="Next chapter"
                  title="Next chapter"
                  className={`inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition ${
                    chapterIndex >= chapters.length - 1
                      ? 'text-[#C9C1B4]/35 hover:text-[#C9C1B4]/65'
                      : 'text-[#C9C1B4] hover:bg-[#24211C] hover:text-[#F5F1E8]'
                  }`}
                >
                  <SkipForward className="h-3.5 w-3.5" />
                </motion.button>

                <div className="min-w-0 pl-1">
                  <div className="flex items-center gap-2 truncate text-[12.5px] font-medium text-[#F5F1E8]">
                    <span className="truncate">
                      {activeChapter.code === 'Intro' ? 'Intro' : `Ch. ${activeChapter.code}`} ·{' '}
                      {activeChapter.shortLabel}
                    </span>
                    {duration > 0 && (
                      <span className="hidden shrink-0 font-mono text-[10px] tabular-nums text-[#C9C1B4]/75 sm:inline">
                        {formatTime(currentTime)} / {formatTime(duration)}
                      </span>
                    )}
                  </div>
                  <div className="truncate text-[11px] text-[#C9C1B4]">{statusText}</div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  transition={MICRO_FAST}
                  type="button"
                  onClick={() => setTranscriptOpen(!transcriptOpen)}
                  aria-expanded={transcriptOpen}
                  className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-[11.5px] font-medium whitespace-nowrap transition-colors ${
                    transcriptOpen
                      ? 'border-[#D95F24] bg-[#D95F24]/18 text-[#F5F1E8]'
                      : 'border-[#F5F1E8]/18 text-[#C9C1B4] hover:border-[#F5F1E8]/40 hover:text-[#F5F1E8]'
                  }`}
                >
                  <BlurMorphIcon iconKey={transcriptOpen ? 'down' : 'text'}>
                    {transcriptOpen ? (
                      <ChevronDown className="h-3.5 w-3.5" />
                    ) : (
                      <FileText className="h-3.5 w-3.5" />
                    )}
                  </BlurMorphIcon>
                  <span className="hidden sm:inline">
                    {transcriptOpen ? 'Hide' : 'Script'}
                  </span>
                </motion.button>

                <motion.button
                  whileTap={{ scale: 0.92 }}
                  transition={MICRO_FAST}
                  type="button"
                  onClick={() => {
                    stop();
                    setTranscriptOpen(false);
                    setDockOpen(false);
                  }}
                  aria-label="Close narration"
                  title="Close narration"
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[#C9C1B4] transition-colors hover:bg-[#24211C] hover:text-[#F5F1E8]"
                >
                  <X className="h-4 w-4" />
                </motion.button>
              </div>
            </motion.div>

            {/* Subtle clickable playback progress rail */}
            {duration > 0 && (
              <button
                type="button"
                aria-label="Seek narration position"
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  seekToFraction((e.clientX - rect.left) / Math.max(1, rect.width));
                }}
                className="block h-[3px] w-full cursor-pointer bg-[#F5F1E8]/10"
              >
                <span
                  className="block h-full bg-[#D95F24] transition-[width] duration-100"
                  style={{ width: `${progressPct}%` }}
                />
              </button>
            )}
          </>
        )}
      </motion.div>
    </div>
  );
}
