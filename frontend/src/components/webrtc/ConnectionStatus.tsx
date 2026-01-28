/**
 * 연결 상태 표시 컴포넌트
 */
import { useWebRTCStore } from '@/stores/useWebRTCStore';

const CONNECTION_STATE_LABELS: Record<
  RTCPeerConnectionState,
  { label: string; color: string; emoji: string }
> = {
  new: { label: '준비 중', color: '#gray', emoji: '⏳' },
  connecting: { label: '연결 중', color: '#fbbf24', emoji: '🔄' },
  connected: { label: '연결됨', color: '#10b981', emoji: '✅' },
  disconnected: { label: '연결 끊김', color: '#f97316', emoji: '⚠️' },
  failed: { label: '연결 실패', color: '#ef4444', emoji: '❌' },
  closed: { label: '종료됨', color: '#6b7280', emoji: '🔒' },
};

export const ConnectionStatus = () => {
  const { peers, isConnected, roomId, userId } = useWebRTCStore();

  return (
    <div style={styles.container}>
      <h3 style={styles.title}>🌐 연결 상태</h3>

      <div style={styles.infoBox}>
        <div style={styles.infoRow}>
          <span style={styles.label}>방 ID:</span>
          <span style={styles.value}>{roomId || '-'}</span>
        </div>
        <div style={styles.infoRow}>
          <span style={styles.label}>사용자 ID:</span>
          <span style={styles.value}>{userId || '-'}</span>
        </div>
        <div style={styles.infoRow}>
          <span style={styles.label}>시그널링 서버:</span>
          <span style={{ ...styles.value, color: isConnected ? '#10b981' : '#ef4444' }}>
            {isConnected ? '✅ 연결됨' : '❌ 연결 안 됨'}
          </span>
        </div>
      </div>

      <div style={styles.peersSection}>
        <h4 style={styles.subtitle}>👥 참가자 ({Object.keys(peers).length}명)</h4>
        {Object.keys(peers).length === 0 ? (
          <div style={styles.emptyState}>참가자가 없습니다.</div>
        ) : (
          <div style={styles.peerList}>
            {Object.values(peers).map((peer) => {
              const status = CONNECTION_STATE_LABELS[peer.connectionState];
              return (
                <div key={peer.id} style={styles.peerItem}>
                  <div style={styles.peerId}>
                    <span style={styles.peerEmoji}>{status.emoji}</span>
                    <span>{peer.id}</span>
                  </div>
                  <div style={{ ...styles.peerStatus, color: status.color }}>
                    {status.label}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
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
  infoBox: {
    backgroundColor: '#374151',
    padding: '16px',
    borderRadius: '8px',
    marginBottom: '16px',
  },
  infoRow: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: '8px',
  },
  label: {
    color: '#9ca3af',
    fontSize: '14px',
  },
  value: {
    color: '#f9fafb',
    fontSize: '14px',
    fontWeight: 'bold',
  },
  peersSection: {
    marginTop: '16px',
  },
  subtitle: {
    margin: '0 0 12px 0',
    fontSize: '16px',
    fontWeight: 'bold',
  },
  emptyState: {
    textAlign: 'center',
    padding: '24px',
    color: '#6b7280',
    fontSize: '14px',
  },
  peerList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  peerItem: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '12px',
    backgroundColor: '#374151',
    borderRadius: '8px',
  },
  peerId: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '14px',
  },
  peerEmoji: {
    fontSize: '16px',
  },
  peerStatus: {
    fontSize: '12px',
    fontWeight: 'bold',
  },
};
