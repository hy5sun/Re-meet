import { useEffect, useRef } from "react";
import { useWebRTCStore } from "../../stores/useWebRTCStore";

/**
 * 비디오가 없는 페이지에서 peer 오디오를 재생하기 위한 숨겨진 <audio> 요소.
 * WebRTC 스트림은 DOM 미디어 요소에 연결되어야 브라우저가 소리를 출력합니다.
 */
export default function PeerAudio() {
  const peers = useWebRTCStore((s) => s.peers);
  const myUserId = useWebRTCStore((s) => s.myUserId);
  const audioRefs = useRef<Record<string, HTMLAudioElement | null>>({});

  useEffect(() => {
    Object.entries(peers).forEach(([peerId, peer]) => {
      if (peerId === myUserId || !peer.stream) return;

      const el = audioRefs.current[peerId];
      if (el && el.srcObject !== peer.stream) {
        el.srcObject = peer.stream;
        el.play().catch(() => {});
      }
    });
  }, [peers, myUserId]);

  return (
    <div style={{ position: "absolute", width: 0, height: 0, overflow: "hidden" }}>
      {Object.entries(peers)
        .filter(([id]) => id !== myUserId)
        .map(([id]) => (
          <audio
            key={id}
            ref={(el) => { audioRefs.current[id] = el; }}
            autoPlay
            playsInline
          />
        ))}
    </div>
  );
}
