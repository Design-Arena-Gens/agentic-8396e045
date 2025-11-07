'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { scenes, totalDurationMs } from '@/lib/scenes';

const musicTrack =
  'https://cdn.pixabay.com/download/audio/2023/04/24/audio_600bfad418.mp3?filename=far-east-dreams-145570.mp3';
const fluteTrack =
  'https://cdn.pixabay.com/download/audio/2022/10/12/audio_82178c17da.mp3?filename=indian-spiritual-flute-12109.mp3';

interface TimelineState {
  currentSceneIndex: number;
  sceneElapsed: number;
  timelineElapsed: number;
  complete: boolean;
}

const INITIAL_TIMELINE: TimelineState = {
  currentSceneIndex: 0,
  sceneElapsed: 0,
  timelineElapsed: 0,
  complete: false
};

function useTimeline(isStarted: boolean) {
  const [timeline, setTimeline] = useState<TimelineState>(INITIAL_TIMELINE);
  const startRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isStarted) {
      setTimeline(INITIAL_TIMELINE);
      if (typeof window !== 'undefined') {
        window.speechSynthesis?.cancel();
      }
      return;
    }

    startRef.current = performance.now();

    const update = () => {
      if (startRef.current === null) return;
      const now = performance.now();
      const elapsed = now - startRef.current;
      const cappedElapsed = Math.min(elapsed, totalDurationMs);

      let cumulative = 0;
      let activeIndex = scenes.length - 1;
      let sceneElapsed = scenes[activeIndex].durationMs;

      for (let i = 0; i < scenes.length; i += 1) {
        const sceneStart = cumulative;
        const sceneEnd = cumulative + scenes[i].durationMs;
        if (cappedElapsed >= sceneStart && cappedElapsed < sceneEnd) {
          activeIndex = i;
          sceneElapsed = cappedElapsed - sceneStart;
          break;
        }
        cumulative = sceneEnd;
      }

      setTimeline({
        currentSceneIndex: activeIndex,
        sceneElapsed,
        timelineElapsed: cappedElapsed,
        complete: cappedElapsed >= totalDurationMs
      });

      if (elapsed < totalDurationMs) {
        rafRef.current = requestAnimationFrame(update);
      }
    };

    rafRef.current = requestAnimationFrame(update);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isStarted]);

  return timeline;
}

function useNarration(isStarted: boolean, activeSceneIndex: number) {
  const [supported, setSupported] = useState(false);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      setSupported(true);
    }
  }, []);

  useEffect(() => {
    if (!supported || !isStarted) return;
    const synthesis = window.speechSynthesis;
    synthesis.cancel();

    const scene = scenes[activeSceneIndex];
    const utterance = new SpeechSynthesisUtterance(scene.narrationHindi);
    utterance.lang = 'hi-IN';
    utterance.pitch = 1;
    utterance.rate = 0.92;
    utterance.volume = 1;

    const setVoice = () => {
      const availableVoices = synthesis.getVoices();
      const hindiVoice = availableVoices.find((voice) => voice.lang.toLowerCase().includes('hi'));
      if (hindiVoice) {
        utterance.voice = hindiVoice;
      }
      synthesis.speak(utterance);
    };

    if (synthesis.getVoices().length === 0) {
      const handleVoices = () => {
        setVoice();
        synthesis.removeEventListener('voiceschanged', handleVoices);
      };
      synthesis.addEventListener('voiceschanged', handleVoices);
    } else {
      setVoice();
    }

    utteranceRef.current = utterance;

    return () => {
      synthesis.cancel();
    };
  }, [supported, isStarted, activeSceneIndex]);

  return supported;
}

const ambientOverlays: Record<string, string> = {
  dawn: 'from-[#1d1c32] via-[#2a1c1a] to-[#0d0c14]',
  day: 'from-[#1c1c1c] via-[#111111] to-[#0b0b0b]',
  night: 'from-[#040409] via-[#140910] to-[#06030b]'
};

export default function Home() {
  const [isStarted, setIsStarted] = useState(false);
  const [hasUserInteracted, setHasUserInteracted] = useState(false);

  const timeline = useTimeline(isStarted);
  const narrationSupported = useNarration(isStarted, timeline.currentSceneIndex);

  const currentScene = scenes[timeline.currentSceneIndex];
  const sceneProgress = useMemo(() => {
    return Math.min(
      1,
      timeline.sceneElapsed / scenes[timeline.currentSceneIndex].durationMs
    );
  }, [timeline.sceneElapsed, timeline.currentSceneIndex]);

  const overallProgress = useMemo(() => {
    return Number((timeline.timelineElapsed / totalDurationMs).toFixed(3));
  }, [timeline.timelineElapsed]);

  const beginJourney = async () => {
    setHasUserInteracted(true);
    setIsStarted(true);
    try {
      const musicElement = document.getElementById('score-track') as HTMLAudioElement | null;
      const fluteElement = document.getElementById('flute-track') as HTMLAudioElement | null;
      await musicElement?.play();
      await fluteElement?.play();
    } catch (error) {
      console.warn('Autoplay blocked until further interaction', error);
    }
  };

  const resetJourney = () => {
    setIsStarted(false);
    setHasUserInteracted(false);
    const musicElement = document.getElementById('score-track') as HTMLAudioElement | null;
    const fluteElement = document.getElementById('flute-track') as HTMLAudioElement | null;
    musicElement?.pause();
    fluteElement?.pause();
    if (musicElement) musicElement.currentTime = 0;
    if (fluteElement) fluteElement.currentTime = 0;
    if (typeof window !== 'undefined') {
      window.speechSynthesis?.cancel();
    }
  };

  return (
    <main className="relative min-h-screen overflow-hidden font-body">
      <div className={`absolute inset-0 bg-gradient-to-br ${ambientOverlays[currentScene.ambient]} opacity-70`} />
      <div className="scrolling-stars" />

      {scenes.map((scene, index) => {
        const isActive = index === timeline.currentSceneIndex;
        const stateClass = isActive ? 'enter' : 'exit';
        const depth = index <= timeline.currentSceneIndex ? 'z-20' : 'z-10';
        return (
          <div
            key={scene.id}
            className={`scene-backdrop scenic-layer absolute inset-0 ${stateClass} ${depth}`}
            style={{
              backgroundImage: `linear-gradient(180deg, rgba(0,0,0,0.25) 0%, rgba(0,0,0,0.65) 70%), url(${scene.backgroundImage})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center'
            }}
          />
        );
      })}

      <div className="relative z-30 flex min-h-screen flex-col justify-between px-6 py-10 sm:px-12">
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="voice-indicator" />
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-taj-gold/70">Cinematic Learning Capsule</p>
              <h1 className="mt-1 font-display text-2xl uppercase tracking-[0.4em] text-taj-gold sm:text-3xl">
                The Constitution of the Taj Mahal
              </h1>
            </div>
          </div>
          <div className="hidden text-right sm:block">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-taj-gold/70">Duration</p>
            <p className="text-sm text-taj-gold">~{Math.round(totalDurationMs / 60000)}.5 minutes</p>
          </div>
        </header>

        <section className="mt-12 flex flex-1 flex-col justify-center gap-10 sm:gap-16">
          <div className="max-w-5xl space-y-6 rounded-3xl bg-black/20 p-8 cinematic-blur shadow-2xl shadow-taj-gold/10">
            <span
              className="scene-accent block"
              style={{ width: `${20 + sceneProgress * 40}%`, maxWidth: '120px' }}
            />
            <p className="text-xs uppercase tracking-[0.4em] text-taj-gold/70">अध्याय {timeline.currentSceneIndex + 1}</p>
            <h2 className="font-display text-4xl text-taj-gold sm:text-5xl scene-title">
              {currentScene.title}
            </h2>
            <p className="subtitle-glow text-lg text-taj-blush/90 sm:text-xl">{currentScene.subtitle}</p>
            <p className="narration-text text-base leading-relaxed text-taj-blush/90 sm:text-lg">
              {currentScene.narrationHindi}
            </p>
          </div>

          <div className="flex w-full flex-wrap gap-3 text-sm text-taj-blush/80">
            {currentScene.highlights.map((highlight) => (
              <span
                key={highlight}
                className="rounded-full border border-taj-gold/40 bg-white/5 px-4 py-2 backdrop-blur-sm"
              >
                {highlight}
              </span>
            ))}
          </div>
        </section>

        <footer className="mt-10 space-y-4">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div className="timeline-bar" style={{ width: `${overallProgress * 100}%` }} />
          </div>
          <div className="flex items-center justify-between text-xs uppercase tracking-[0.3em] text-white/60">
            <span>0:00</span>
            <span>{(timeline.timelineElapsed / 1000).toFixed(0)}s</span>
            <span>{Math.round(totalDurationMs / 1000)}s</span>
          </div>
          {timeline.complete && (
            <button
              onClick={resetJourney}
              className="mt-4 inline-flex items-center justify-center rounded-full border border-taj-gold/40 bg-white/10 px-6 py-2 text-[0.65rem] font-semibold uppercase tracking-[0.3em] text-taj-gold transition hover:bg-white/20"
            >
              Replay Journey
            </button>
          )}
        </footer>
      </div>

      {!hasUserInteracted && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/80 backdrop-blur-md">
          <div className="max-w-md space-y-6 rounded-3xl border border-taj-gold/30 bg-black/60 p-10 text-center shadow-[0_0_50px_rgba(226,182,108,0.25)]">
            <h2 className="font-display text-3xl text-taj-gold">यात्रा प्रारम्भ करें</h2>
            <p className="text-sm text-taj-blush/80">
              शांत बैठें, श्वास लें, और ताजमहल की आत्मा को महसूस करें। नीचे टैप करने पर कथावाचक की आवाज़, साज़ और दृश्यों का प्रवाह शुरू हो जाएगा।
            </p>
            <button
              onClick={beginJourney}
              className="w-full rounded-full border border-taj-gold/60 bg-gradient-to-r from-taj-ember/80 to-taj-gold/80 py-3 font-semibold uppercase tracking-[0.3em] text-black shadow-lg shadow-taj-gold/40 transition hover:from-taj-gold/90 hover:to-taj-ember/90"
            >
              Begin Journey
            </button>
            {!narrationSupported && (
              <p className="text-xs text-red-200/70">
                आपका ब्राउज़र हिंदी वॉयसओवर का पूर्ण समर्थन नहीं करता, पर दृश्य अब भी उपलब्ध हैं।
              </p>
            )}
          </div>
        </div>
      )}

      <audio id="score-track" loop src={musicTrack} preload="auto" />
      <audio id="flute-track" loop src={fluteTrack} preload="auto" />
    </main>
  );
}
