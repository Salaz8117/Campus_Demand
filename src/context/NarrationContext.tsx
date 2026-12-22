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
const AUTO_ADVANCE_KEY = 'cml_narration_autoadvance_v1';
const QUOTA_COOLDOWN_KEY = 'cml_tts_quota_until_v1';

// Tiny silent WAV used synchronously inside user click gestures to unlock audio playback
// in Safari/Chrome/iframes before awaiting asynchronous TTS synthesis.
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

interface CachedAudio {
  url: string;
  provider: string;
  model: string;
}

class StudioQuotaError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'StudioQuotaError';
  }
}

interface NarrationContextValue {
  chapters: NarrationChapter[];
  /** Chapter currently visible in the viewport (synced via scroll). */
  visibleChapterId: ChapterId;
  /** Backwards-compatible alias pointing to the chapter currently playing/selected for audio. */
  activeChapterId: ChapterId;
  /** Chapter whose audio is loaded/playing/paused. */
  playingChapterId: ChapterId;
  activeChapter: NarrationChapter;
  setActiveChapterId: (id: ChapterId) => void;
  isSupported: boolean;
  isLoading: boolean;
  loadingChapterId: ChapterId | null;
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
  autoAdvance: boolean;
  setAutoAdvance: (value: boolean) => void;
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
  prevChapter: () => boolean;
  nextChapter: () => boolean;
  seekToFraction: (fraction: number) => void;
  toggleMute: () => void;
  setVolume: (v: number) => void;
  clearError: () => void;
  isChapterCached: (id: ChapterId) => boolean;
  getAudioUrl: (id?: ChapterId, voice?: StudioVoiceId) => string;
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

function getBundledAudioUrl(voice: StudioVoiceId, chapterId: ChapterId): string {
  return `/audio/${voice}/${chapterId}.mp3`;
}

function formatProviderLabel(providerHeader: string | null): string {
  if (providerHeader === 'bundled') return 'Studio audio · Built-in';
  if (providerHeader === 'elevenlabs') return 'ElevenLabs studio voice';
  if (providerHeader === 'browser-speech') return 'Browser voice · Fallback';
  if (providerHeader === 'gemini-tts') return 'Studio voice';
  return 'Studio audio · Built-in';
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

function readInitialAutoAdvance(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const saved = window.localStorage.getItem(AUTO_ADVANCE_KEY);
    if (saved === 'false') return false;
  } catch {
    // Ignore storage access failures
  }
  return true;
}

function isQuotaCoolingDown(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage.getItem(QUOTA_COOLDOWN_KEY);
    const until = raw ? Number(raw) : 0;
    if (until > Date.now()) return true;
    if (until > 0) window.localStorage.removeItem(QUOTA_COOLDOWN_KEY);
  } catch {
    // Ignore storage errors
  }
  return false;
}

function markQuotaCooldown(minutes = 30) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(QUOTA_COOLDOWN_KEY, String(Date.now() + minutes * 60 * 1000));
  } catch {
    // Ignore storage errors
  }
}

function pickPreferredBrowserVoice(presetId: StudioVoiceId): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  const english = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
  const pool = english.length ? english : voices;
  const preferredNames =
    presetId === 'kore'
      ? ['Samantha', 'Google UK English Female', 'Aria', 'Ava', 'Karen', 'Moira']
      : presetId === 'zephyr'
      ? ['Google US English', 'Jenny', 'Serena', 'Tessa', 'Allison']
      : ['Daniel', 'Google UK English Male', 'Oliver', 'Arthur', 'Guy', 'Alex'];
  for (const target of preferredNames) {
    const hit = pool.find((v) => v.name.toLowerCase().includes(target.toLowerCase()));
    if (hit) return hit;
  }
  return pool.find((v) => /natural|enhanced|neural/i.test(v.name)) || pool[0] || null;
}

export function NarrationProvider({ children }: { children: React.ReactNode }) {
  const isSupported =
    typeof window !== 'undefined' &&
    (typeof Audio !== 'undefined' || 'speechSynthesis' in window);

  // Keep scrolled chapter separate from playing chapter so scrolling never corrupts playback
  const [visibleChapterId, setVisibleChapterId] = useState<ChapterId>('hero');
  const [playingChapterId, setPlayingChapterId] = useState<ChapterId>('hero');
  const [voiceId, setVoiceIdState] = useState<StudioVoiceId>(readInitialVoice);
  const [autoAdvance, setAutoAdvanceState] = useState<boolean>(readInitialAutoAdvance);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingChapterId, setLoadingChapterId] = useState<ChapterId | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolumeState] = useState(0.92);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [activeSentenceIndex, setActiveSentenceIndex] = useState(-1);
  const [providerLabel, setProviderLabel] = useState('Studio audio · Built-in');
  const [error, setError] = useState<string | null>(null);
  const [dockOpen, setDockOpen] = useState(true);
  const [transcriptOpen, setTranscriptOpen] = useState(false);
  const [cacheVersion, setCacheVersion] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const unlockedRef = useRef(false);
  const cacheRef = useRef<Map<string, CachedAudio>>(new Map());
  const inFlightRef = useRef<Map<string, Promise<CachedAudio>>>(new Map());
  const loadedKeyRef = useRef<string | null>(null);
  const sessionRef = useRef(0);
  const advanceTimerRef = useRef<number | null>(null);
  const usingSpeechFallbackRef = useRef(false);
  const speechIdxRef = useRef(0);

  const volumeRef = useRef(volume);
  const mutedRef = useRef(isMuted);
  const voiceRef = useRef(voiceId);
  const autoAdvanceRef = useRef(autoAdvance);
  const isPlayingRef = useRef(isPlaying);
  const isPausedRef = useRef(isPaused);
  const playingChapterIdRef = useRef<ChapterId>(playingChapterId);
  const playChapterRef = useRef<
    (id?: ChapterId, startSentence?: number, overrideVoice?: StudioVoiceId) => Promise<void>
  >(async () => {});

  volumeRef.current = volume;
  mutedRef.current = isMuted;
  voiceRef.current = voiceId;
  autoAdvanceRef.current = autoAdvance;
  isPlayingRef.current = isPlaying;
  isPausedRef.current = isPaused;
  playingChapterIdRef.current = playingChapterId;

  const activeChapter = useMemo(
    () => NARRATION_CHAPTERS.find((c) => c.id === playingChapterId) || NARRATION_CHAPTERS[0],
    [playingChapterId]
  );

  const clearAdvanceTimer = () => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  };

  const cancelBrowserSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser speech cancel failures
      }
    }
  }, []);

  /**
   * Synchronously unlocks the persistent <audio> element during a click gesture
   * so async TTS generation never loses autoplay permission.
   */
  const unlockAudioElement = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || unlockedRef.current) return;
    const prevSrc = audio.src;
    if (!prevSrc) {
      audio.src = SILENT_WAV_DATA_URI;
      audio.muted = true;
      const p = audio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          audio.pause();
          audio.currentTime = 0;
          audio.muted = mutedRef.current;
          unlockedRef.current = true;
        }).catch(() => {
          audio.muted = mutedRef.current;
        });
      } else {
        audio.muted = mutedRef.current;
        unlockedRef.current = true;
      }
    } else {
      unlockedRef.current = true;
    }
  }, []);

  /**
   * Honest browser speechSynthesis fallback when the studio voice API daily quota is reached.
   * Plays sentence-by-sentence with live transcript sync and seamless auto-advance.
   */
  const playWithBrowserSpeech = useCallback(
    (
      chapter: NarrationChapter,
      startSentence: number,
      targetVoice: StudioVoiceId,
      sessionId: number
    ) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setIsLoading(false);
        setLoadingChapterId(null);
        setIsPlaying(false);
        setError('Studio voice daily quota reached and browser speech is unavailable.');
        return;
      }

      cancelBrowserSpeech();
      usingSpeechFallbackRef.current = true;
      setProviderLabel(formatProviderLabel('browser-speech'));
      setError(null);
      setIsLoading(false);
      setLoadingChapterId(null);
      setIsPaused(false);
      setIsPlaying(true);

      const estDuration = Math.max(8, Math.round(chapter.sentences.join(' ').length / 13.5));
      setDuration(estDuration);

      const speakSentence = (idx: number) => {
        if (sessionRef.current !== sessionId) return;
        if (idx >= chapter.sentences.length) {
          const currentIdx = NARRATION_CHAPTERS.findIndex((c) => c.id === chapter.id);
          const nextItem =
            autoAdvanceRef.current && currentIdx >= 0 && currentIdx < NARRATION_CHAPTERS.length - 1
              ? NARRATION_CHAPTERS[currentIdx + 1]
              : null;

          if (nextItem) {
            setActiveSentenceIndex(-1);
            clearAdvanceTimer();
            advanceTimerRef.current = window.setTimeout(() => {
              void playChapterRef.current(nextItem.id, 0, voiceRef.current);
            }, 420);
            return;
          }

          usingSpeechFallbackRef.current = false;
          setIsPlaying(false);
          setIsPaused(false);
          setCurrentTime(0);
          setActiveSentenceIndex(-1);
          return;
        }

        speechIdxRef.current = idx;
        setActiveSentenceIndex(idx);
        setCurrentTime(getSentenceStartFraction(chapter.sentences, idx) * estDuration);

        const utt = new SpeechSynthesisUtterance(chapter.sentences[idx]);
        const chosen = pickPreferredBrowserVoice(targetVoice);
        if (chosen) utt.voice = chosen;
        utt.rate = 0.96;
        utt.pitch = 1.0;
        utt.volume = mutedRef.current ? 0 : volumeRef.current;

        utt.onend = () => {
          if (sessionRef.current !== sessionId) return;
          speakSentence(idx + 1);
        };
        utt.onerror = (event) => {
          if (sessionRef.current !== sessionId) return;
          if (event.error === 'interrupted' || event.error === 'canceled') return;
          setIsPlaying(false);
          setIsPaused(false);
          usingSpeechFallbackRef.current = false;
        };

        window.speechSynthesis.speak(utt);
      };

      speakSentence(Math.max(0, Math.min(startSentence, chapter.sentences.length - 1)));
    },
    [cancelBrowserSpeech]
  );

  /**
   * Resolves a chapter's pre-bundled static MP3 directly from public/audio/<voice>/<chapter>.mp3.
   * Zero API latency, zero rate limits, works offline inside the deployed site.
   * Falls back to /api/narrate only if a bundled file is missing.
   */
  const ensureChapterAudio = useCallback(
    async (chapterId: ChapterId, targetVoice: StudioVoiceId): Promise<CachedAudio> => {
      const cacheKey = `${targetVoice}:${chapterId}`;
      const existing = cacheRef.current.get(cacheKey);
      if (existing) return existing;

      const bundledUrl = getBundledAudioUrl(targetVoice, chapterId);
      const bundledEntry: CachedAudio = {
        url: bundledUrl,
        provider: 'bundled',
        model: 'bundled-mp3',
      };

      // Verify the bundled MP3 exists via a quick HEAD check before falling back to API
      try {
        const head = await fetch(bundledUrl, { method: 'HEAD' });
        if (head.ok) {
          cacheRef.current.set(cacheKey, bundledEntry);
          setCacheVersion((v) => v + 1);
          return bundledEntry;
        }
      } catch {
        // If HEAD is blocked in some proxy/browser context, still trust bundled path
        cacheRef.current.set(cacheKey, bundledEntry);
        setCacheVersion((v) => v + 1);
        return bundledEntry;
      }

      if (isQuotaCoolingDown()) {
        throw new StudioQuotaError('Studio voice daily quota reached.');
      }

      const inFlight = inFlightRef.current.get(cacheKey);
      if (inFlight) return inFlight;

      const chapter = NARRATION_CHAPTERS.find((c) => c.id === chapterId) || NARRATION_CHAPTERS[0];
      const promise = (async (): Promise<CachedAudio> => {
        const res = await fetch('/api/narrate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chapterId: chapter.id,
            text: chapter.sentences.join(' '),
            voice: targetVoice,
          }),
        });

        if (!res.ok) {
          let message = `Unable to generate studio narration (${res.status}).`;
          let code: string | undefined;
          try {
            const payload = (await res.json()) as { error?: string; code?: string };
            if (payload?.error) message = payload.error;
            if (payload?.code) code = payload.code;
          } catch {
            // Keep fallback HTTP message
          }
          if (res.status === 429 || code === 'QUOTA_EXHAUSTED') {
            markQuotaCooldown(30);
            throw new StudioQuotaError(message);
          }
          throw new Error(message);
        }

        const provider = res.headers.get('X-TTS-Provider') || 'gemini-tts';
        const model = res.headers.get('X-TTS-Model') || 'gemini-3.8-flash-tts';
        const blob = await res.blob();
        if (!blob.size) {
          throw new Error('Studio voice returned an empty audio clip.');
        }

        const url = URL.createObjectURL(blob);
        const entry: CachedAudio = { url, provider, model };
        cacheRef.current.set(cacheKey, entry);
        setCacheVersion((v) => v + 1);
        return entry;
      })();

      inFlightRef.current.set(cacheKey, promise);
      try {
        return await promise;
      } finally {
        inFlightRef.current.delete(cacheKey);
      }
    },
    []
  );

  // Clear any legacy TTS quota cooldown since all 24 narration tracks are bundled locally
  useEffect(() => {
    try {
      window.localStorage.removeItem(QUOTA_COOLDOWN_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Create one persistent Audio element on mount and clean up URLs on unmount
  useEffect(() => {
    if (typeof Audio === 'undefined') return;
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
      if (usingSpeechFallbackRef.current) return;
      const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
      setCurrentTime(audio.currentTime);
      if (dur > 0) {
        setDuration(dur);
        const chapter =
          NARRATION_CHAPTERS.find((c) => c.id === playingChapterIdRef.current) ||
          NARRATION_CHAPTERS[0];
        const idx = getSentenceIndexAtFraction(chapter.sentences, audio.currentTime / dur);
        setActiveSentenceIndex(idx);
      }
    };

    const handleEnded = () => {
      if (audio.src === SILENT_WAV_DATA_URI || usingSpeechFallbackRef.current) return;

      const currentIdx = NARRATION_CHAPTERS.findIndex(
        (c) => c.id === playingChapterIdRef.current
      );
      const nextChapterItem =
        autoAdvanceRef.current && currentIdx >= 0 && currentIdx < NARRATION_CHAPTERS.length - 1
          ? NARRATION_CHAPTERS[currentIdx + 1]
          : null;

      if (nextChapterItem) {
        setActiveSentenceIndex(-1);
        clearAdvanceTimer();
        advanceTimerRef.current = window.setTimeout(() => {
          void playChapterRef.current(nextChapterItem.id, 0, voiceRef.current);
        }, 420);
        return;
      }

      setIsPlaying(false);
      setIsPaused(false);
      setCurrentTime(0);
      setActiveSentenceIndex(-1);
    };

    const handleAudioError = () => {
      if (!audio.src || audio.src === SILENT_WAV_DATA_URI || usingSpeechFallbackRef.current) return;
      setIsPlaying(false);
      setIsPaused(false);
      setIsLoading(false);
      setLoadingChapterId(null);
      setError('Audio playback could not start. Press play to retry.');
    };

    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleAudioError);

    return () => {
      clearAdvanceTimer();
      cancelBrowserSpeech();
      sessionRef.current += 1;
      audio.pause();
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleAudioError);
      audio.src = '';
      for (const entry of cacheRef.current.values()) {
        if (entry.url.startsWith('blob:')) {
          URL.revokeObjectURL(entry.url);
        }
      }
      cacheRef.current.clear();
    };
  }, [cancelBrowserSpeech]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;
    audio.muted = isMuted;
  }, [volume, isMuted]);

  const stop = useCallback(() => {
    clearAdvanceTimer();
    cancelBrowserSpeech();
    usingSpeechFallbackRef.current = false;
    sessionRef.current += 1;
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      if (audio.src && audio.src !== SILENT_WAV_DATA_URI) {
        audio.currentTime = 0;
      }
    }
    setIsLoading(false);
    setLoadingChapterId(null);
    setIsPlaying(false);
    setIsPaused(false);
    setCurrentTime(0);
    setActiveSentenceIndex(-1);
  }, [cancelBrowserSpeech]);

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
      window.setTimeout(done, 1800);
    });
  };

  const playChapter = useCallback(
    async (id?: ChapterId, startSentence = 0, overrideVoice?: StudioVoiceId) => {
      clearAdvanceTimer();
      cancelBrowserSpeech();
      unlockAudioElement();

      const targetId = id || playingChapterIdRef.current || visibleChapterId;
      const targetVoice = overrideVoice || voiceRef.current;
      const chapter = NARRATION_CHAPTERS.find((c) => c.id === targetId) || NARRATION_CHAPTERS[0];

      setPlayingChapterId(targetId);
      playingChapterIdRef.current = targetId;
      setDockOpen(true);
      setError(null);

      if (!isSupported) {
        setError('Audio playback is not supported in this browser.');
        return;
      }

      const audio = audioRef.current;
      const cacheKey = `${targetVoice}:${chapter.id}`;
      sessionRef.current += 1;
      const sessionId = sessionRef.current;

      if (!audio) {
        playWithBrowserSpeech(chapter, startSentence, targetVoice, sessionId);
        return;
      }

      try {
        usingSpeechFallbackRef.current = false;

        // Fast path: audio for this exact chapter + voice is already attached to <audio>
        if (loadedKeyRef.current === cacheKey && audio.src && audio.src !== SILENT_WAV_DATA_URI) {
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
          setLoadingChapterId(null);
          setIsPaused(false);
          setIsPlaying(true);
          return;
        }

        const cached = cacheRef.current.get(cacheKey);
        audio.pause();
        setIsPlaying(false);
        setIsPaused(false);
        setCurrentTime(0);
        setActiveSentenceIndex(startSentence);

        let entry = cached;
        if (!entry) {
          setIsLoading(true);
          setLoadingChapterId(targetId);
          entry = await ensureChapterAudio(targetId, targetVoice);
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
        setLoadingChapterId(null);
        setIsPaused(false);
        setIsPlaying(true);
      } catch (err) {
        if (sessionRef.current !== sessionId) return;
        if (err instanceof DOMException && err.name === 'AbortError') return;

        // Gracefully switch to honest built-in browser voice when Free Tier TTS hits 429 quota
        if (err instanceof StudioQuotaError) {
          playWithBrowserSpeech(chapter, startSentence, targetVoice, sessionId);
          return;
        }

        setIsLoading(false);
        setLoadingChapterId(null);
        setIsPlaying(false);
        setIsPaused(false);
        if (err instanceof DOMException && err.name === 'NotAllowedError') {
          setError('Audio is ready — tap play once to begin narration.');
        } else {
          setError(err instanceof Error ? err.message : 'Unable to play studio voice narration.');
        }
      }
    },
    [
      cancelBrowserSpeech,
      ensureChapterAudio,
      isSupported,
      playWithBrowserSpeech,
      unlockAudioElement,
      visibleChapterId,
    ]
  );

  playChapterRef.current = playChapter;

  const togglePlayPause = useCallback(() => {
    unlockAudioElement();
    if (isLoading) {
      stop();
      return;
    }

    if (usingSpeechFallbackRef.current) {
      if (isPlaying) {
        clearAdvanceTimer();
        cancelBrowserSpeech();
        setIsPlaying(false);
        setIsPaused(true);
        return;
      }
      if (isPaused) {
        const chapter =
          NARRATION_CHAPTERS.find((c) => c.id === playingChapterIdRef.current) ||
          NARRATION_CHAPTERS[0];
        sessionRef.current += 1;
        playWithBrowserSpeech(
          chapter,
          Math.max(0, speechIdxRef.current),
          voiceRef.current,
          sessionRef.current
        );
        return;
      }
    }

    const audio = audioRef.current;
    const currentKey = `${voiceRef.current}:${playingChapterIdRef.current}`;
    if (isPlaying && audio) {
      clearAdvanceTimer();
      audio.pause();
      setIsPlaying(false);
      setIsPaused(true);
      return;
    }
    if (
      audio &&
      isPaused &&
      loadedKeyRef.current === currentKey &&
      audio.src &&
      audio.src !== SILENT_WAV_DATA_URI
    ) {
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

    void playChapter(playingChapterIdRef.current, Math.max(0, activeSentenceIndex));
  }, [
    activeSentenceIndex,
    cancelBrowserSpeech,
    isLoading,
    isPaused,
    isPlaying,
    playChapter,
    playWithBrowserSpeech,
    stop,
    unlockAudioElement,
  ]);

  const replayChapter = useCallback(() => {
    void playChapter(playingChapterIdRef.current, 0);
  }, [playChapter]);

  const prevChapter = useCallback((): boolean => {
    const idx = NARRATION_CHAPTERS.findIndex((c) => c.id === playingChapterIdRef.current);
    if (idx <= 0) return false;
    void playChapter(NARRATION_CHAPTERS[idx - 1].id, 0);
    return true;
  }, [playChapter]);

  const nextChapter = useCallback((): boolean => {
    const idx = NARRATION_CHAPTERS.findIndex((c) => c.id === playingChapterIdRef.current);
    if (idx < 0 || idx >= NARRATION_CHAPTERS.length - 1) return false;
    void playChapter(NARRATION_CHAPTERS[idx + 1].id, 0);
    return true;
  }, [playChapter]);

  const seekToFraction = useCallback(
    (fraction: number) => {
      const clamped = Math.max(0, Math.min(1, fraction));
      const chapter =
        NARRATION_CHAPTERS.find((c) => c.id === playingChapterIdRef.current) ||
        NARRATION_CHAPTERS[0];
      const nextIdx = getSentenceIndexAtFraction(chapter.sentences, clamped);
      if (usingSpeechFallbackRef.current) {
        sessionRef.current += 1;
        playWithBrowserSpeech(chapter, nextIdx, voiceRef.current, sessionRef.current);
        return;
      }
      const audio = audioRef.current;
      if (!audio || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
      const targetTime = clamped * audio.duration;
      audio.currentTime = targetTime;
      setCurrentTime(targetTime);
      setActiveSentenceIndex(nextIdx);
    },
    [playWithBrowserSpeech]
  );

  /**
   * Called by scroll observers: updates which chapter is visible in the viewport.
   * Only shifts the dock's active chapter when idle (never interrupts playing or paused audio).
   */
  const setActiveChapterId = useCallback((id: ChapterId) => {
    setVisibleChapterId(id);
    if (!isPlayingRef.current && !isPausedRef.current) {
      setPlayingChapterId((prev) => {
        if (prev !== id) {
          setError(null);
          setCurrentTime(0);
          setDuration(0);
          setActiveSentenceIndex(-1);
        }
        return id;
      });
    }
  }, []);

  const setVoiceId = useCallback(
    (nextVoice: StudioVoiceId) => {
      setVoiceIdState(nextVoice);
      voiceRef.current = nextVoice;
      try {
        window.localStorage.setItem(VOICE_STORAGE_KEY, nextVoice);
      } catch {
        // Ignore storage errors
      }
      setError(null);
      if (isPlayingRef.current) {
        void playChapter(playingChapterIdRef.current, Math.max(0, activeSentenceIndex), nextVoice);
      } else {
        loadedKeyRef.current = null;
        setCurrentTime(0);
        setDuration(0);
        setIsPaused(false);
      }
    },
    [activeSentenceIndex, playChapter]
  );

  const setAutoAdvance = useCallback((value: boolean) => {
    setAutoAdvanceState(value);
    autoAdvanceRef.current = value;
    try {
      window.localStorage.setItem(AUTO_ADVANCE_KEY, String(value));
    } catch {
      // Ignore storage errors
    }
  }, []);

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

  const isChapterCached = useCallback(
    (_id: ChapterId) => {
      void cacheVersion;
      return true;
    },
    [cacheVersion]
  );

  const getAudioUrl = useCallback(
    (id?: ChapterId, voice?: StudioVoiceId) => {
      return getBundledAudioUrl(voice || voiceRef.current, id || playingChapterIdRef.current);
    },
    []
  );

  const value = useMemo<NarrationContextValue>(
    () => ({
      chapters: NARRATION_CHAPTERS,
      visibleChapterId,
      activeChapterId: visibleChapterId,
      playingChapterId,
      activeChapter,
      setActiveChapterId,
      isSupported,
      isLoading,
      loadingChapterId,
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
      stop,
      replayChapter,
      prevChapter,
      nextChapter,
      seekToFraction,
      toggleMute,
      setVolume,
      clearError,
      isChapterCached,
      getAudioUrl,
    }),
    [
      activeChapter,
      activeSentenceIndex,
      autoAdvance,
      clearError,
      currentTime,
      dockOpen,
      duration,
      error,
      getAudioUrl,
      isChapterCached,
      isLoading,
      isMuted,
      isPaused,
      isPlaying,
      isSupported,
      loadingChapterId,
      nextChapter,
      playChapter,
      playingChapterId,
      prevChapter,
      providerLabel,
      replayChapter,
      seekToFraction,
      setActiveChapterId,
      setAutoAdvance,
      setVoiceId,
      setVolume,
      stop,
      toggleMute,
      togglePlayPause,
      transcriptOpen,
      visibleChapterId,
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
