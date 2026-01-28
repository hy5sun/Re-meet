import { useEffect, useRef, useState, useCallback } from "react";
import WaveSurfer from "wavesurfer.js";
import RegionsPlugin from "wavesurfer.js/dist/plugins/regions.esm.js";
import { Play, Pause } from "lucide-react";
import Button from "./Button";

interface AudioWaveformProps {
  url: string;
  onRegionChange: (start: number, end: number) => void;
}

const AudioWaveform = ({ url, onRegionChange }: AudioWaveformProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const wavesurferRef = useRef<WaveSurfer | null>(null);
  const regionRef = useRef<any>(null);

  const [isReady, setIsReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  const playingRef = useRef(false);

  useEffect(() => {
    if (!containerRef.current) return;

    const ws = WaveSurfer.create({
      container: containerRef.current,
      backend: "MediaElement",
      waveColor: "#9ca3af",
      progressColor: "#3b82f6",
      cursorColor: "#1f2937",
      barWidth: 2,
      barGap: 3,
      barRadius: 3,
      height: 120,
      normalize: false,
      hideScrollbar: true,
    });

    const regions = ws.registerPlugin(RegionsPlugin.create());

    ws.on("play", () => {
      playingRef.current = true;
      setIsPlaying(true);
    });

    ws.on("pause", () => {
      playingRef.current = false;
      setIsPlaying(false);
    });

    ws.on("finish", () => {
      playingRef.current = false;
      setIsPlaying(false);
    });

    ws.on("ready", () => {
      const duration = ws.getDuration();
      regions.clearRegions();

      const end = Math.min(duration, 10);

      const region = regions.addRegion({
        start: 0,
        end,
        drag: true,
        resize: true,
        color: "rgba(59, 130, 246, 0.35)",
      });

      regionRef.current = region;
      onRegionChange(0, end);
      setIsReady(true);
    });

    regions.on("region-updated", (region) => {
      regionRef.current = region;
      onRegionChange(region.start, region.end);
    });

    regions.on("region-update-end", (region) => {
      regionRef.current = region;
      if (!playingRef.current) {
        ws.setTime(region.start);
      }
    });

    ws.on("timeupdate", (time) => {
      if (!playingRef.current || !regionRef.current) return;

      if (time >= regionRef.current.end - 0.05) {
        ws.pause();
        ws.setTime(regionRef.current.start);
      }
    });

    wavesurferRef.current = ws;

    return () => {
      ws.destroy();
      wavesurferRef.current = null;
    };
  }, [onRegionChange]);

  useEffect(() => {
    if (!wavesurferRef.current || !url) return;
    setIsReady(false);
    wavesurferRef.current.load(url);
  }, [url]);

  // 재생/일시정지 토글
  const togglePlay = useCallback(() => {
    const ws = wavesurferRef.current;
    const region = regionRef.current;

    if (!ws || !region || !isReady) return;

    if (playingRef.current) {
      ws.pause();
    } else {
      const current = ws.getCurrentTime();
      if (current < region.start || current >= region.end) {
        ws.setTime(region.start);
      }
      ws.play();
    }
  }, [isReady]);

  return (
    <div className="w-full bg-zinc-50 rounded-xl p-6 border border-zinc-200">
      <div className="flex justify-between mb-4">
        <h4 className="text-sm font-bold text-zinc-700">Audio Editing</h4>
        <span className="text-xs text-zinc-400">
          드래그하여 사용할 구간을 선택하세요
        </span>
      </div>

      <div className="bg-white rounded-lg border border-zinc-100 mb-6">
        <div ref={containerRef} className="w-full" />
      </div>

      <div className="flex justify-center">
        <Button
          variant="secondary"
          onClick={togglePlay}
          disabled={!isReady}
          className="px-8 py-2 h-12"
        >
          {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          <span className="ml-2">
            {isPlaying ? "일시정지" : "구간 미리듣기"}
          </span>
        </Button>
      </div>
    </div>
  );
};

export default AudioWaveform;
