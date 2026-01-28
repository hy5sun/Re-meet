/**
 * 디바이스 선택 컴포넌트
 */
import { useEffect, useState } from 'react';
import { useWebRTCStore } from '@/stores/useWebRTCStore';

export const DeviceSelector = () => {
  const { toggleAudio, toggleVideo, isAudioEnabled, isVideoEnabled, myStream } = useWebRTCStore();
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [audioDevices, setAudioDevices] = useState<MediaDeviceInfo[]>([]);

  // 디바이스 목록 조회
  const getDevices = async () => {
    try {
      const deviceList = await navigator.mediaDevices.enumerateDevices();
      setVideoDevices(deviceList.filter((d) => d.kind === 'videoinput'));
      setAudioDevices(deviceList.filter((d) => d.kind === 'audioinput'));
    } catch (err) {
      console.error('[DeviceSelector] 디바이스 조회 실패:', err);
    }
  };

  useEffect(() => {
    getDevices();
  }, [myStream]);

  const switchDevice = async (deviceId: string, kind: 'video' | 'audio') => {
    if (!myStream) {
      console.warn('[DeviceSelector] 스트림이 없습니다.');
      return;
    }

    try {
      const constraints: MediaStreamConstraints =
        kind === 'video'
          ? {
              video: {
                deviceId: { exact: deviceId },
                width: { ideal: 1280 },
                height: { ideal: 720 },
              },
              audio: myStream.getAudioTracks().length > 0,
            }
          : {
              video: myStream.getVideoTracks().length > 0,
              audio: { deviceId: { exact: deviceId } },
            };

      // 기존 스트림 중지
      myStream.getTracks().forEach((track) => track.stop());

      // 새 스트림 획득
      const newStream = await navigator.mediaDevices.getUserMedia(constraints);
      useWebRTCStore.getState().setMyStream(newStream);

      console.log('[DeviceSelector] 디바이스 전환 완료:', kind, deviceId);
    } catch (err) {
      console.error('[DeviceSelector] 디바이스 전환 실패:', err);
    }
  };

  return (
    <div style={styles.container}>
      <h3 style={styles.title}>🎛️ 디바이스 설정</h3>

      <div style={styles.section}>
        <label style={styles.label}>
          📹 카메라
          <select
            style={styles.select}
            onChange={(e) => switchDevice(e.target.value, 'video')}
          >
            <option value="">카메라를 선택하세요</option>
            {videoDevices.map((device) => (
              <option key={device.deviceId} value={device.deviceId}>
                {device.label || `카메라 ${device.deviceId.slice(0, 5)}`}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div style={styles.section}>
        <label style={styles.label}>
          🎤 마이크
          <select
            style={styles.select}
            onChange={(e) => switchDevice(e.target.value, 'audio')}
          >
            <option value="">마이크를 선택하세요</option>
            {audioDevices.map((device) => (
              <option key={device.deviceId} value={device.deviceId}>
                {device.label || `마이크 ${device.deviceId.slice(0, 5)}`}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div style={styles.controls}>
        <button
          style={{
            ...styles.button,
            backgroundColor: isAudioEnabled ? '#10b981' : '#ef4444',
          }}
          onClick={toggleAudio}
          disabled={!myStream}
        >
          {isAudioEnabled ? '🎤 음소거' : '🔇 음소거 해제'}
        </button>
        <button
          style={{
            ...styles.button,
            backgroundColor: isVideoEnabled ? '#10b981' : '#ef4444',
          }}
          onClick={toggleVideo}
          disabled={!myStream}
        >
          {isVideoEnabled ? '📹 카메라 끄기' : '📹 카메라 켜기'}
        </button>
      </div>

      <div style={styles.info}>
        디바이스 수: 카메라 {videoDevices.length}개, 마이크 {audioDevices.length}개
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
  section: {
    marginBottom: '16px',
  },
  label: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    fontSize: '14px',
    color: '#9ca3af',
  },
  select: {
    padding: '10px',
    backgroundColor: '#374151',
    color: '#f9fafb',
    border: '1px solid #4b5563',
    borderRadius: '8px',
    fontSize: '14px',
    cursor: 'pointer',
  },
  controls: {
    display: 'flex',
    gap: '12px',
    marginTop: '16px',
  },
  button: {
    flex: 1,
    padding: '12px',
    border: 'none',
    borderRadius: '8px',
    color: 'white',
    fontSize: '14px',
    fontWeight: 'bold',
    cursor: 'pointer',
    transition: 'opacity 0.2s',
  },
  info: {
    marginTop: '16px',
    fontSize: '12px',
    color: '#6b7280',
    textAlign: 'center',
  },
};
