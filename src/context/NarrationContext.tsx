import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { NARRATION_CHAPTERS, type ChapterId, type NarrationChapter } from '../data/storyContent';

export type StudioVoiceId = 'charon' | 'zephyr' | 'kore';

export interface StudioVoiceOption {
  id: StudioVoiceId;
  label: string;
  shortLabel: string;
  description: string;
}

export const STUDIO_VOICE_OPTIONS: StudioVoiceOption[] = [
  {
    id: 'charon',
    label: 'Warm Documentary',
    shortLabel: 'Warm',
    description: 'Calm, grounded storyteller',
  },
  {
    id: 'zephyr',
    label: 'Natural Editorial',
    shortLabel: 'Editorial',
    description: 'Clear, engaging host',
  },
  {
    id: 'kore',
    label: 'Studio Narrator',
    shortLabel: 'Studio',
    description: 'Poised, intimate voiceover',
  },
];

const VOICE_STORAGE_KEY = 'cml_studio_voice_v1';

interface CachedAudio {
  url: string;
  provider: string;
  model: string;
}

interface NarrationContextValue {
  chapters: NarrationChapter[];
  activeChapterId: ChapterId;
  activeChapter: NarrationChapter;
  setActiveChapterId: (id: ChapterId) => void;
  isSupported: boolean;
  isLoading: boolean;
  isPlaying: boolean;
  isPaused: boolean;
  isMuted: boolean;
  volume: number;
  currentTime: number;
  duration: number;
  activeSentenceIndex: number;
  voiceId: StudioVoiceId;
  voices: StudioVoiceOption[];
  providerLabel: string;
  error: string | null;
  dockOpen: boolean;
  transcriptOpen: boolean;
  setDockOpen: (open: boolean) => void;
  setTranscriptOpen: (open: boolean) => void;
  setVoiceId: (id: StudioVoiceId) => void;
  playChapter: (id?: ChapterId, startSentence?: number, overrideVoice?: StudioVoiceId) => void;
  togglePlayPause: () => void;
  stop: () => void;
  replayChapter: () => void;
  seekToFraction: (fraction: number) => void;
  toggleMute: () => void;
  setVolume: (v: number) => void;
  clearError: () => void;
}

const NarrationContext = createContext<NarrationContextValue | null>(null);

function computeSentenceWeights(sentences: string[]): { starts: number[]; total: number } {
  const weights = sentences.map((s) => Math.max(8, s.trim().length + 14));
  const total = weights.reduce((acc, w) => acc + w, 0) || 1;
  const starts: number[] = [];
  let cursor = 0;
  for (const w of weights) {
    starts.push(cursor / total);
    cursor += w;
  }
  return { starts, total };
}

function getSentenceIndexAtFraction(sentences: string[], fraction: number): number {
  if (!sentences.length) return -1;
  const clamped = Math.max(0, Math.min(0.9999, fraction));
  const { starts } = computeSentenceWeights(sentences);
  let idx = 0;
  for (let i = 0; i < starts.length; i += 1) {
    if (clamped >= starts[i]) idx = i;
  }
  return idx;
}

function getSentenceStartFraction(sentences: string[], index: number): number {
  if (!sentences.length || index <= 0) return 0;
  const { starts } = computeSentenceWeights(sentences);
  return starts[Math.min(index, starts.length - 1)] ?? 0;
}

function formatProviderLabel(providerHeader: string | null): string {
  if (providerHeader === 'elevenlabs') return 'ElevenLabs studio voice';
  if (providerHeader === 'gemini-tts') return 'Studio voice';
  return 'Studio voice';
}

function readInitialVoice(): StudioVoiceId {
  if (typeof window === 'undefined') return 'charon';
  try {
    const saved = window.localStorage.getItem(VOICE_STORAGE_KEY);
    if (saved === 'charon' || saved === 'zephyr' || saved === 'kore') return saved;
  } catch {
    // Ignore storage access failures
  }
  return 'charon';
}

export function NarrationProvider({ children }: { children: React.ReactNode }) {
  const isSupported = typeof window !== 'undefined' && typeof Audio !== 'undefined';

  const [activeChapterId, setActiveChapterIdState] = useState<ChapterId>('hero');
  const [voiceId, setVoiceIdState] = useState<StudioVoiceId>(readInitialVoice);
  const [isLoading, setIsLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolumeState] = useState(0.92);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [activeSentenceIndex, setActiveSentenceIndex] = useState(-1);
  const [providerLabel, setProviderLabel] = useState('Studio voice');
  const [error, setError] = useState<string | null>(null);
  const [dockOpen, setDockOpen] = useState(true);
  const [transcriptOpen, setTranscriptOpen] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const cacheRef = useRef<Map<string, CachedAudio>>(new Map());
  const loadedKeyRef = useRef<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const sessionRef = useRef(0);
  const volumeRef = useRef(volume);
  const mutedRef = useRef(isMuted);
  const activeChapterRef = useRef<NarrationChapter>(NARRATION_CHAPTERS[0]);
  const isPlayingRef = useRef(isPlaying);

  volumeRef.current = volume;
  mutedRef.current = isMuted;
  isPlayingRef.current = isPlaying;

  const activeChapter = useMemo(
    () => NARRATION_CHAPTERS.find((c) => c.id === activeChapterId) || NARRATION_CHAPTERS[0],
    [activeChapterId]
  );
  activeChapterRef.current = activeChapter;

  // Create one persistent Audio element on mount and clean up URLs on unmount
  useEffect(() => {
    if (!isSupported) return;
    const audio = new Audio();
    audio.preload = 'auto';
    audio.volume = volumeRef.current;
    audio.muted = mutedRef.current;
    audioRef.current = audio;

    const handleLoadedMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };

    const handleTimeUpdate = () => {
      const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
      setCurrentTime(audio.currentTime);
      if (dur > 0) {
        setDuration(dur);
        const idx = getSentenceIndexAtFraction(
          activeChapterRef.current.sentences,
          audio.currentTime / dur
        );
        setActiveSentenceIndex(idx);
      }
    };

    const handleEnded = () => {
      setIsPlaying(false);
      setIsPaused(false);
      setCurrentTime(0);
      setActiveSentenceIndex(-1);
    };

    const handleAudioError = () => {
      if (!audio.src) return;
      setIsPlaying(false);
      setIsPaused(false);
      setIsLoading(false);
      setError('Audio playback could not start. Press play to retry.');
    };

    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleAudioError);

    return () => {
      sessionRef.current += 1;
      abortRef.current?.abort();
      audio.pause();
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleAudioError);
      audio.src = '';
      for (const entry of cacheRef.current.values()) {
        URL.revokeObjectURL(entry.url);
      }
      cacheRef.current.clear();
    };
  }, [isSupported]);

  // Keep audio element volume & mute in sync
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;
    audio.muted = isMuted;
  }, [volume, isMuted]);

  const stop = useCallback(() => {
    sessionRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setIsLoading(false);
    setIsPlaying(false);
    setIsPaused(false);
    setCurrentTime(0);
    setActiveSentenceIndex(-1);
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const waitForMetadata = (audio: HTMLAudioElement): Promise<number> => {
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      return Promise.resolve(audio.duration);
    }
    return new Promise((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        audio.removeEventListener('loadedmetadata', done);
        audio.removeEventListener('canplay', done);
        resolve(Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0);
      };
      audio.addEventListener('loadedmetadata', done);
      audio.addEventListener('canplay', done);
      window.setTimeout(done, 1500);
    });
  };

  const playChapter = useCallback(
    async (id?: ChapterId, startSentence = 0, overrideVoice?: StudioVoiceId) => {
      const targetId = id || activeChapterId;
      const targetVoice = overrideVoice || voiceId;
      const chapter = NARRATION_CHAPTERS.find((c) => c.id === targetId) || NARRATION_CHAPTERS[0];

      setActiveChapterIdState(targetId);
      setDockOpen(true);
      setError(null);

      const audio = audioRef.current;
      if (!isSupported || !audio) {
        setError('Audio playback is not supported in this browser.');
        return;
      }

      const cacheKey = `${targetVoice}:${chapter.id}`;
      sessionRef.current += 1;
      const sessionId = sessionRef.current;
      abortRef.current?.abort();
      abortRef.current = null;

      try {
        // Fast path: audio for this exact chapter + voice is already loaded
        if (loadedKeyRef.current === cacheKey && audio.src) {
          const dur = await waitForMetadata(audio);
          if (sessionRef.current !== sessionId) return;
          if (dur > 0) {
            const targetTime = getSentenceStartFraction(chapter.sentences, startSentence) * dur;
            audio.currentTime = targetTime;
            setCurrentTime(targetTime);
            setDuration(dur);
          }
          setActiveSentenceIndex(startSentence);
          audio.volume = volumeRef.current;
          audio.muted = mutedRef.current;
          await audio.play();
          if (sessionRef.current !== sessionId) return;
          setIsLoading(false);
          setIsPaused(false);
          setIsPlaying(true);
          return;
        }

        // Pause current audio immediately while loading/switching
        audio.pause();
        setIsPlaying(false);
        setIsPaused(false);
        setCurrentTime(0);
        setActiveSentenceIndex(startSentence);

        let entry = cacheRef.current.get(cacheKey);
        if (!entry) {
          setIsLoading(true);
          const controller = new AbortController();
          abortRef.current = controller;

          const res = await fetch('/api/narrate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              chapterId: chapter.id,
              text: chapter.sentences.join(' '),
              voice: targetVoice,
            }),
            signal: controller.signal,
          });

          if (!res.ok) {
            let message = `Unable to generate studio narration (${res.status}).`;
            try {
              const payload = (await res.json()) as { error?: string };
              if (payload?.error) message = payload.error;
            } catch {
              // Keep fallback HTTP message
            }
            throw new Error(message);
          }

          const provider = res.headers.get('X-TTS-Provider') || 'gemini-tts';
          const model = res.headers.get('X-TTS-Model') || 'gemini-3.8-flash-tts';
          const blob = await res.blob();
          if (!blob.size) {
            throw new Error('Studio voice returned an empty audio clip.');
          }

          if (sessionRef.current !== sessionId) return;
          const url = URL.createObjectURL(blob);
          entry = { url, provider, model };
          cacheRef.current.set(cacheKey, entry);
        }

        if (sessionRef.current !== sessionId) return;

        setProviderLabel(formatProviderLabel(entry.provider));
        loadedKeyRef.current = cacheKey;
        audio.src = entry.url;
        audio.load();

        const dur = await waitForMetadata(audio);
        if (sessionRef.current !== sessionId) return;

        if (dur > 0) {
          const targetTime = getSentenceStartFraction(chapter.sentences, startSentence) * dur;
          audio.currentTime = targetTime;
          setCurrentTime(targetTime);
          setDuration(dur);
        }

        audio.volume = volumeRef.current;
        audio.muted = mutedRef.current;
        await audio.play();

        if (sessionRef.current !== sessionId) return;
        setIsLoading(false);
        setIsPaused(false);
        setIsPlaying(true);
      } catch (err) {
        if (sessionRef.current !== sessionId) return;
        if (err instanceof DOMException && err.name === 'AbortError') return;

        setIsLoading(false);
        setIsPlaying(false);
        setIsPaused(false);
        if (err instanceof DOMException && err.name === 'NotAllowedError') {
          setError('Browser blocked playback. Tap play to start narration.');
        } else {
          setError(err instanceof Error ? err.message : 'Unable to play studio voice narration.');
        }
      }
    },
    [activeChapterId, isSupported, voiceId]
  );

  const togglePlayPause = useCallback(() => {
    const audio = audioRef.current;
    if (isLoading) {
      stop();
      return;
    }
    if (!audio) return;

    const currentKey = `${voiceId}:${activeChapterId}`;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      setIsPaused(true);
      return;
    }
    if (isPaused && loadedKeyRef.current === currentKey && audio.src) {
      setError(null);
      audio
        .play()
        .then(() => {
          setIsPlaying(true);
          setIsPaused(false);
        })
        .catch(() => {
          setError('Tap play again to resume narration.');
        });
      return;
    }

    void playChapter(activeChapterId, Math.max(0, activeSentenceIndex));
  }, [activeChapterId, activeSentenceIndex, isLoading, isPaused, isPlaying, playChapter, stop, voiceId]);

  const replayChapter = useCallback(() => {
    void playChapter(activeChapterId, 0);
  }, [activeChapterId, playChapter]);

  const seekToFraction = useCallback((fraction: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
    const clamped = Math.max(0, Math.min(1, fraction));
    const targetTime = clamped * audio.duration;
    audio.currentTime = targetTime;
    setCurrentTime(targetTime);
    setActiveSentenceIndex(
      getSentenceIndexAtFraction(activeChapterRef.current.sentences, clamped)
    );
  }, []);

  const setActiveChapterId = useCallback((id: ChapterId) => {
    setActiveChapterIdState((prev) => {
      if (prev !== id) {
        setError(null);
      }
      return id;
    });
  }, []);

  const setVoiceId = useCallback(
    (nextVoice: StudioVoiceId) => {
      setVoiceIdState(nextVoice);
      try {
        window.localStorage.setItem(VOICE_STORAGE_KEY, nextVoice);
      } catch {
        // Ignore storage errors
      }
      setError(null);
      if (isPlayingRef.current) {
        void playChapter(activeChapterRef.current.id, Math.max(0, activeSentenceIndex), nextVoice);
      } else {
        // Reset loaded key so next play uses the newly selected voice
        loadedKeyRef.current = null;
        setCurrentTime(0);
        setDuration(0);
        setIsPaused(false);
      }
    },
    [activeSentenceIndex, playChapter]
  );

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      mutedRef.current = next;
      return next;
    });
  }, []);

  const setVolume = useCallback((v: number) => {
    const clamped = Math.max(0, Math.min(1, v));
    setVolumeState(clamped);
    volumeRef.current = clamped;
    if (clamped > 0 && mutedRef.current) {
      setIsMuted(false);
      mutedRef.current = false;
    }
  }, []);

  const value = useMemo<NarrationContextValue>(
    () => ({
      chapters: NARRATION_CHAPTERS,
      activeChapterId,
      activeChapter,
      setActiveChapterId,
      isSupported,
      isLoading,
      isPlaying,
      isPaused,
      isMuted,
      volume,
      currentTime,
      duration,
      activeSentenceIndex,
      voiceId,
      voices: STUDIO_VOICE_OPTIONS,
      providerLabel,
      error,
      dockOpen,
      transcriptOpen,
      setDockOpen,
      setTranscriptOpen,
      setVoiceId,
      playChapter,
      togglePlayPause,
      stop,
      replayChapter,
      seekToFraction,
      toggleMute,
      setVolume,
      clearError,
    }),
    [
      activeChapter,
      activeChapterId,
      activeSentenceIndex,
      clearError,
      currentTime,
      dockOpen,
      duration,
      error,
      isLoading,
      isMuted,
      isPaused,
      isPlaying,
      isSupported,
      playChapter,
      providerLabel,
      replayChapter,
      seekToFraction,
      setActiveChapterId,
      setVoiceId,
      setVolume,
      stop,
      toggleMute,
      togglePlayPause,
      transcriptOpen,
      voiceId,
      volume,
    ]
  );

  return <NarrationContext.Provider value={value}>{children}</NarrationContext.Provider>;
}

export function useNarration() {
  const ctx = useContext(NarrationContext);
  if (!ctx) throw new Error('useNarration must be used inside NarrationProvider');
  return ctx;
}
