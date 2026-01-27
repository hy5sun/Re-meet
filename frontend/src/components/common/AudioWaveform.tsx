import { useEffect, useRef, useState } from "react";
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
  const wavesurfer = useRef<WaveSurfer | null>(null);
  const activeRegion = useRef<any>(null); 
  const [isPlaying, setIsPlaying] = useState(false);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    if (!containerRef.current) return;

    const ws = WaveSurfer.create({
      container: containerRef.current,
      waveColor: "#cbd5e1",
      progressColor: "#3b82f6",
      cursorColor: "#3b82f6",
      barWidth: 2,
      barGap: 3,
      barRadius: 3,
      height: 120,
      url: url,
      minPxPerSec: 30, 
      hideScrollbar: false,
    });

    const wsRegions = ws.registerPlugin(RegionsPlugin.create());

    ws.on("ready", () => {
      try {
        if (!wavesurfer.current || wavesurfer.current !== ws) return;
        const duration = ws.getDuration();
        if (!duration) return;

        wsRegions.clearRegions();
        const reg = wsRegions.addRegion({
          start: 0,
          end: Math.min(duration, 10),
          color: "rgba(59, 130, 246, 0.2)",
          drag: true,
          resize: true,
        });
        activeRegion.current = reg;
        setIsReady(true);
      } catch (e) {
        console.warn(e);
      }
    });

    wsRegions.on("region-out", (region) => {
      if (region === activeRegion.current) {
        ws.pause();
        ws.setTime(region.end);
      }
    });

    wsRegions.on("region-updated", (region) => {
      activeRegion.current = region;
      onRegionChange(region.start, region.end);
    });

    ws.on("play", () => setIsPlaying(true));
    ws.on("pause", () => setIsPlaying(false));
    ws.on("finish", () => setIsPlaying(false));

    wavesurfer.current = ws;

    return () => {
      ws.destroy();
      if (wavesurfer.current === ws) wavesurfer.current = null;
    };
  }, [url]);

  const togglePlay = () => {
    const ws = wavesurfer.current;
    if (!ws || !activeRegion.current || !isReady) return;

    try {
      if (isPlaying) {
        ws.pause();
      } else {
        const currentTime = ws.getCurrentTime();
        // 끝 지점에 도달했거나 범위를 벗어났으면 시작점으로 이동
        // 0.05초 정도의 여유를 두어 정확한 재시작을 보장함
        if (currentTime >= activeRegion.current.end - 0.05 || currentTime < activeRegion.current.start) {
          ws.setTime(activeRegion.current.start);
        }
        ws.play();
      }
    } catch (error) {
      console.warn("Playback error caught:", error);
    }
  };

  return (
    <div className="w-full bg-zinc-50 rounded-xl p-6 border border-zinc-200">
      <div className="flex items-center justify-between mb-4">
        <h4 className="text-sm font-bold text-zinc-700">Audio Editing</h4>
        <span className="text-xs text-zinc-400 font-medium">좌우로 스크롤하여 구간을 선택하세요</span>
      </div>

      <div className="overflow-x-auto custom-scrollbar mb-6 bg-white rounded-lg border border-zinc-100">
        <div ref={containerRef} className="w-full" />
      </div>

      <div className="flex items-center justify-center">
        <Button 
          variant="secondary" 
          onClick={togglePlay} 
          className="py-2 px-8 h-12 text-sm shadow-sm disabled:opacity-50"
          disabled={!isReady}
        >
          {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
          <span className="ml-2">{isPlaying ? "일시정지" : "구간 미리듣기"}</span>
        </Button>
      </div>
    </div>
  );
};

export default AudioWaveform;