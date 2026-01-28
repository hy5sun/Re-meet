/**
 * WebRTC 테스트 페이지
 * - 모든 WebRTC 기능을 테스트할 수 있는 통합 페이지
 */
import { useState } from "react";
import { useMediaStream } from "@/hooks/useMediaStream";
import { useWebRTCStore } from "@/stores/useWebRTCStore";
import { createSignalingService } from "@/services/signaling";
import { LocalLoopbackTest } from "@/utils/webrtc/LocalLoopbackTest";
import { ConnectionStatus } from "@/components/webrtc/ConnectionStatus";
import { DeviceSelector } from "@/components/webrtc/DeviceSelector";
import { VideoGrid } from "@/components/webrtc/VideoGrid";

export const WebRTCTestPage = () => {
  const { stream, error, isLoading, startStream, stopStream } =
    useMediaStream();
  const { joinRoom, leaveRoom, setMyStream, isConnected } = useWebRTCStore();

  const [roomId, setRoomId] = useState("test-room-001");
  const [userId, setUserId] = useState(
    "user-" + Math.random().toString(36).slice(2, 7),
  );
  const [loopbackTest, setLoopbackTest] = useState<LocalLoopbackTest | null>(
    null,
  );
  const [loopbackStream, setLoopbackStream] = useState<MediaStream | null>(
    null,
  );

  /**
   * 시나리오 1: 로컬 스트림 시작
   */
  const handleStartStream = async () => {
    try {
      const mediaStream = await startStream();
      setMyStream(mediaStream);
      alert("✅ 카메라/마이크 시작 성공!");
    } catch (err) {
      alert("❌ 카메라/마이크 시작 실패: " + (err as Error).message);
    }
  };

  /**
   * 시나리오 2: 방 입장 (Mock 시그널링)
   */
  const handleJoinRoom = async () => {
    if (!stream) {
      alert("먼저 카메라/마이크를 시작하세요!");
      return;
    }

    try {
      const signalingService = createSignalingService();
      await joinRoom(roomId, userId, signalingService);
      alert("✅ 방 입장 성공! (2초 후 가상 Peer 참가)");
    } catch (err) {
      alert("❌ 방 입장 실패: " + (err as Error).message);
    }
  };

  /**
   * 시나리오 3: 방 퇴장
   */
  const handleLeaveRoom = () => {
    leaveRoom();
    alert("✅ 방 퇴장 완료!");
  };

  /**
   * 시나리오 4: Loopback 테스트
   */
  const handleLoopbackTest = async () => {
    if (!stream) {
      alert("먼저 카메라/마이크를 시작하세요!");
      return;
    }

    try {
      const test = new LocalLoopbackTest();
      const receivedStream = await test.startTest(stream);
      setLoopbackTest(test);
      setLoopbackStream(receivedStream);
      alert("✅ Loopback 테스트 성공! 좌우 비디오를 확인하세요.");
    } catch (err) {
      alert("❌ Loopback 테스트 실패: " + (err as Error).message);
    }
  };

  /**
   * Loopback 테스트 종료
   */
  const handleStopLoopback = () => {
    if (loopbackTest) {
      loopbackTest.close();
      setLoopbackTest(null);
      setLoopbackStream(null);
      alert("✅ Loopback 테스트 종료!");
    }
  };

  return (
    <div style={styles.page}>
      <h1 style={styles.pageTitle}>🧪 WebRTC 테스트 페이지</h1>
      <p style={styles.description}>
        백엔드 없이 WebRTC 기능을 테스트하는 페이지입니다. Mock 시그널링을
        사용합니다.
      </p>

      <div style={styles.grid}>
        {/* 왼쪽: 테스트 시나리오 */}
        <div style={styles.leftPanel}>
          {/* 시나리오 1: 로컬 스트림 */}
          <section style={styles.section}>
            <h2 style={styles.sectionTitle}>1️⃣ 로컬 스트림 테스트</h2>
            <p style={styles.sectionDesc}>카메라/마이크 접근 및 스트림 획득</p>
            <div style={styles.buttonGroup}>
              <button
                style={{
                  ...styles.button,
                  backgroundColor: stream ? "#6b7280" : "#3b82f6",
                }}
                onClick={handleStartStream}
                disabled={isLoading || !!stream}
              >
                {isLoading
                  ? "⏳ 시작 중..."
                  : stream
                    ? "✅ 스트림 시작됨"
                    : "▶️ 스트림 시작"}
              </button>
              <button
                style={{ ...styles.button, backgroundColor: "#ef4444" }}
                onClick={stopStream}
                disabled={!stream}
              >
                ⏹️ 스트림 중지
              </button>
            </div>
            {error && <div style={styles.error}>❌ {error}</div>}
          </section>

          {/* 시나리오 2: Mock 시그널링 */}
          <section style={styles.section}>
            <h2 style={styles.sectionTitle}>2️⃣ Mock 시그널링 테스트</h2>
            <p style={styles.sectionDesc}>가상 Peer와 연결 시뮬레이션</p>
            <div style={styles.inputGroup}>
              <label style={styles.label}>
                방 ID:
                <input
                  style={styles.input}
                  type="text"
                  value={roomId}
                  onChange={(e) => setRoomId(e.target.value)}
                  disabled={isConnected}
                />
              </label>
              <label style={styles.label}>
                사용자 ID:
                <input
                  style={styles.input}
                  type="text"
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  disabled={isConnected}
                />
              </label>
            </div>
            <div style={styles.buttonGroup}>
              <button
                style={{ ...styles.button, backgroundColor: "#10b981" }}
                onClick={handleJoinRoom}
                disabled={isConnected || !stream}
              >
                🚪 방 입장
              </button>
              <button
                style={{ ...styles.button, backgroundColor: "#ef4444" }}
                onClick={handleLeaveRoom}
                disabled={!isConnected}
              >
                🚪 방 퇴장
              </button>
            </div>
          </section>

          {/* 시나리오 3: Loopback 테스트 */}
          <section style={styles.section}>
            <h2 style={styles.sectionTitle}>3️⃣ Loopback 테스트</h2>
            <p style={styles.sectionDesc}>로컬에서 WebRTC 연결 검증</p>
            <div style={styles.buttonGroup}>
              <button
                style={{ ...styles.button, backgroundColor: "#8b5cf6" }}
                onClick={handleLoopbackTest}
                disabled={!!loopbackTest || !stream}
              >
                🔄 Loopback 시작
              </button>
              <button
                style={{ ...styles.button, backgroundColor: "#ef4444" }}
                onClick={handleStopLoopback}
                disabled={!loopbackTest}
              >
                ⏹️ Loopback 종료
              </button>
            </div>

            {loopbackTest && (
              <div style={styles.loopbackVideo}>
                <div style={styles.videoContainer}>
                  <h4 style={styles.videoTitle}>송신 (로컬)</h4>
                  <video
                    autoPlay
                    muted
                    playsInline
                    ref={(ref) => {
                      if (ref && stream) ref.srcObject = stream;
                    }}
                    style={styles.video}
                  />
                </div>
                <div style={styles.videoContainer}>
                  <h4 style={styles.videoTitle}>수신 (WebRTC)</h4>
                  <video
                    autoPlay
                    playsInline
                    ref={(ref) => {
                      if (ref && loopbackStream) ref.srcObject = loopbackStream;
                    }}
                    style={styles.video}
                  />
                </div>
              </div>
            )}
          </section>

          {/* 디바이스 선택 */}
          <DeviceSelector />
        </div>

        {/* 오른쪽: 상태 표시 */}
        <div style={styles.rightPanel}>
          <ConnectionStatus />
          <div style={{ marginTop: "20px" }}>
            <VideoGrid />
          </div>
        </div>
      </div>
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  page: {
    padding: "40px 20px",
    maxWidth: "1600px",
    margin: "0 auto",
    backgroundColor: "#111827",
    minHeight: "100vh",
    color: "#f9fafb",
  },
  pageTitle: {
    fontSize: "32px",
    fontWeight: "bold",
    marginBottom: "8px",
    color: "#f9fafb",
  },
  description: {
    fontSize: "16px",
    color: "#9ca3af",
    marginBottom: "32px",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "24px",
  },
  leftPanel: {
    display: "flex",
    flexDirection: "column",
    gap: "20px",
  },
  rightPanel: {
    display: "flex",
    flexDirection: "column",
  },
  section: {
    padding: "20px",
    backgroundColor: "#1f2937",
    borderRadius: "12px",
  },
  sectionTitle: {
    fontSize: "20px",
    fontWeight: "bold",
    marginBottom: "8px",
  },
  sectionDesc: {
    fontSize: "14px",
    color: "#9ca3af",
    marginBottom: "16px",
  },
  buttonGroup: {
    display: "flex",
    gap: "12px",
  },
  button: {
    flex: 1,
    padding: "12px",
    border: "none",
    borderRadius: "8px",
    color: "white",
    fontSize: "14px",
    fontWeight: "bold",
    cursor: "pointer",
    transition: "opacity 0.2s",
  },
  inputGroup: {
    display: "flex",
    flexDirection: "column",
    gap: "12px",
    marginBottom: "16px",
  },
  label: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
    fontSize: "14px",
    color: "#9ca3af",
  },
  input: {
    padding: "10px",
    backgroundColor: "#374151",
    color: "#f9fafb",
    border: "1px solid #4b5563",
    borderRadius: "8px",
    fontSize: "14px",
  },
  error: {
    marginTop: "12px",
    padding: "12px",
    backgroundColor: "#7f1d1d",
    color: "#fecaca",
    borderRadius: "8px",
    fontSize: "14px",
  },
  loopbackVideo: {
    marginTop: "16px",
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "12px",
  },
  videoContainer: {
    backgroundColor: "#000",
    borderRadius: "8px",
    overflow: "hidden",
  },
  videoTitle: {
    padding: "8px",
    backgroundColor: "#374151",
    fontSize: "14px",
    fontWeight: "bold",
    margin: 0,
  },
  video: {
    width: "100%",
    aspectRatio: "16 / 9",
    objectFit: "cover",
  },
};
