/**
 * 비디오 그리드 컴포넌트
 * - 로컬 비디오 + Peer 비디오 표시
 */
import { useEffect, useRef } from 'react';
import { useWebRTCStore } from '@/stores/useWebRTCStore';

export const VideoGrid = () => {
  const { myStream, peers } = useWebRTCStore();
  const localVideoRef = useRef<HTMLVideoElement>(null);

  // 로컬 비디오 설정
  useEffect(() => {
    if (localVideoRef.current && myStream) {
      localVideoRef.current.srcObject = myStream;
    }
  }, [myStream]);

  return (
    <div style={styles.container}>
      <h3 style={styles.title}>📹 비디오</h3>

      <div style={styles.grid}>
        {/* 로컬 비디오 */}
        <div style={styles.videoWrapper}>
          <video
            ref={localVideoRef}
            autoPlay
            muted
            playsInline
            style={styles.video}
          />
          <div style={styles.label}>나 (로컬)</div>
        </div>

        {/* Peer 비디오들 */}
        {Object.values(peers).map((peer) => (
          <PeerVideo key={peer.id} peer={peer} />
        ))}
      </div>
    </div>
  );
};

const PeerVideo = ({ peer }: { peer: any }) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && peer.stream) {
      videoRef.current.srcObject = peer.stream;
    }
  }, [peer.stream]);

  return (
    <div style={styles.videoWrapper}>
      <video ref={videoRef} autoPlay playsInline style={styles.video} />
      <div style={styles.label}>{peer.id}</div>
      {!peer.stream && (
        <div style={styles.noStream}>스트림 대기 중...</div>
      )}
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  container: {
    padding: '20px',
    backgroundColor: '#1f2937',
    borderRadius: '12px',
    color: '#f9fafb',
    fontFamily: 'monospace',
  },
  title: {
    margin: '0 0 16px 0',
    fontSize: '18px',
    fontWeight: 'bold',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
    gap: '16px',
  },
  videoWrapper: {
    position: 'relative',
    backgroundColor: '#000',
    borderRadius: '8px',
    overflow: 'hidden',
    aspectRatio: '16 / 9',
  },
  video: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
  },
  label: {
    position: 'absolute',
    bottom: '8px',
    left: '8px',
    padding: '4px 8px',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    color: 'white',
    fontSize: '12px',
    borderRadius: '4px',
  },
  noStream: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    color: '#6b7280',
    fontSize: '14px',
  },
};
