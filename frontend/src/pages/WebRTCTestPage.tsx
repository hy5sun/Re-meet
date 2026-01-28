/**
 * WebRTC 테스트 페이지
 * - 모든 WebRTC 기능을 테스트할 수 있는 통합 페이지
 * - 실제 Socket.IO 서버 연동 테스트 포함
 */
import { useState } from "react";
import { useMediaStream } from "@/hooks/useMediaStream";
import { useWebRTCStore } from "@/stores/useWebRTCStore";
import { createRoom } from "@/api/roomService";

export const WebRTCTestPage = () => {
  const { stream, error, isLoading, startStream, stopStream } =
    useMediaStream();
  const {
    joinRoom,
    leaveRoom,
    setMyStream,
    isConnected,
    roomCode: currentRoomCode,
    myUserId,
    myNickname,
    peers,
    sendMove,
    sendReady,
  } = useWebRTCStore();

  const [roomCode, setRoomCode] = useState("");
  const [userId, setUserId] = useState(
    "user-" + Math.random().toString(36).slice(2, 9),
  );
  const [nickname, setNickname] = useState(
    "테스터" + Math.floor(Math.random() * 100),
  );
  const [totalCuts, setTotalCuts] = useState(4);
  const [isCreatingRoom, setIsCreatingRoom] = useState(false);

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
   * 시나리오 2: 방 생성
   */
  const handleCreateRoom = async () => {
    setIsCreatingRoom(true);
    try {
      const newRoomCode = await createRoom(totalCuts);
      if (newRoomCode) {
        setRoomCode(newRoomCode);
        alert(`✅ 방 생성 성공! 방 코드: ${newRoomCode}`);
      } else {
        throw new Error("방 코드를 받지 못했습니다");
      }
    } catch (err) {
      console.error("방 생성 에러:", err);
      alert("❌ 방 생성 실패: " + (err as Error).message);
    } finally {
      setIsCreatingRoom(false);
    }
  };

  /**
   * 시나리오 3: 방 입장 (실제 Socket.IO 서버)
   */
  const handleJoinRoom = async () => {
    if (!stream) {
      alert("먼저 카메라/마이크를 시작하세요!");
      return;
    }

    if (!roomCode.trim()) {
      alert("방 코드를 입력하세요!");
      return;
    }

    try {
      await joinRoom(roomCode, userId, nickname);
      alert(`✅ 방 입장 성공! 방 코드: ${roomCode}`);
    } catch (err) {
      alert("❌ 방 입장 실패: " + (err as Error).message);
    }
  };

  /**
   * 방 퇴장
   */
  const handleLeaveRoom = () => {
    leaveRoom();
    alert("✅ 방 퇴장 완료!");
  };

  /**
   * 위치 이동 테스트
   */
  const handleTestMove = () => {
    const x = Math.random() * 500;
    const y = Math.random() * 500;
    sendMove(x, y);
    alert(`📍 위치 이동 전송: (${x.toFixed(1)}, ${y.toFixed(1)})`);
  };

  /**
   * 준비 상태 토글
   */
  const handleTestReady = () => {
    const ready = Math.random() > 0.5;
    sendReady(ready);
    alert(`✅ 준비 상태 전송: ${ready ? "준비 완료" : "준비 취소"}`);
  };

  return (
    <div style={styles.page}>
      <h1 style={styles.pageTitle}>🧪 WebRTC 실제 서버 연동 테스트</h1>
      <p style={styles.description}>
        Socket.IO 백엔드 서버와 실제 WebRTC 통신을 테스트합니다.
        <br />
        다른 브라우저 탭/창에서 같은 방 코드로 접속하여 P2P 연결을 확인하세요.
      </p>

      <div style={styles.grid}>
        {/* 왼쪽: 테스트 시나리오 */}
        <div style={styles.leftPanel}>
          {/* 시나리오 1: 로컬 스트림 */}
          <section style={styles.section}>
            <h2 style={styles.sectionTitle}>1️⃣ 로컬 스트림 시작</h2>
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

          {/* 시나리오 2: 방 생성 */}
          <section style={styles.section}>
            <h2 style={styles.sectionTitle}>2️⃣ 방 생성 (Room API)</h2>
            <p style={styles.sectionDesc}>백엔드 API로 새 방을 생성합니다</p>
            <div style={styles.inputGroup}>
              <label style={styles.label}>
                총 컷 수:
                <input
                  style={styles.input}
                  type="number"
                  value={totalCuts}
                  onChange={(e) => setTotalCuts(Number(e.target.value))}
                  min={1}
                  max={10}
                />
              </label>
            </div>
            <button
              style={{ ...styles.button, backgroundColor: "#10b981" }}
              onClick={handleCreateRoom}
              disabled={isCreatingRoom}
            >
              {isCreatingRoom ? "⏳ 생성 중..." : "🏠 방 생성"}
            </button>
            {roomCode && (
              <div style={styles.success}>
                ✅ 생성된 방 코드: <strong>{roomCode}</strong>
              </div>
            )}
          </section>

          {/* 시나리오 3: 방 입장 */}
          <section style={styles.section}>
            <h2 style={styles.sectionTitle}>3️⃣ 방 입장 (Socket.IO)</h2>
            <p style={styles.sectionDesc}>Socket.IO로 시그널링 서버에 연결</p>
            <div style={styles.inputGroup}>
              <label style={styles.label}>
                방 코드 (6자리):
                <input
                  style={styles.input}
                  type="text"
                  value={roomCode || ""}
                  onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                  placeholder="ABC123"
                  maxLength={6}
                  disabled={isConnected}
                />
              </label>
              <label style={styles.label}>
                사용자 ID (UUID):
                <input
                  style={styles.input}
                  type="text"
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  disabled={isConnected}
                />
              </label>
              <label style={styles.label}>
                닉네임:
                <input
                  style={styles.input}
                  type="text"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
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

          {/* 시나리오 4: Socket.IO 이벤트 테스트 */}
          <section style={styles.section}>
            <h2 style={styles.sectionTitle}>4️⃣ Socket.IO 이벤트 테스트</h2>
            <p style={styles.sectionDesc}>move, ready 이벤트 전송 테스트</p>
            <div style={styles.buttonGroup}>
              <button
                style={{ ...styles.button, backgroundColor: "#8b5cf6" }}
                onClick={handleTestMove}
                disabled={!isConnected}
              >
                📍 위치 이동 전송
              </button>
              <button
                style={{ ...styles.button, backgroundColor: "#f59e0b" }}
                onClick={handleTestReady}
                disabled={!isConnected}
              >
                ✅ 준비 상태 전송
              </button>
            </div>
          </section>

          {/* 시나리오 5: 비디오 미리보기 */}
          {stream && (
            <section style={styles.section}>
              <h2 style={styles.sectionTitle}>5️⃣ 내 비디오</h2>
              <video
                ref={(el) => {
                  if (el && stream) {
                    el.srcObject = stream;
                  }
                }}
                autoPlay
                playsInline
                muted
                style={styles.video}
              />
            </section>
          )}
        </div>

        {/* 오른쪽: 상태 모니터링 */}
        <div style={styles.rightPanel}>
          {/* 연결 상태 */}
          <section style={styles.section}>
            <h2 style={styles.sectionTitle}>📡 연결 상태</h2>
            <div style={styles.infoBox}>
              <p>
                <strong>Socket.IO:</strong>{" "}
                {isConnected ? "✅ 연결됨" : "❌ 연결 안 됨"}
              </p>
              <p>
                <strong>스트림:</strong> {stream ? "✅ 활성화" : "❌ 비활성화"}
              </p>
            </div>
          </section>

          {/* 현재 방 정보 */}
          {isConnected && (
            <section style={styles.section}>
              <h2 style={styles.sectionTitle}>🏠 현재 방 정보</h2>
              <div style={styles.infoBox}>
                <p>
                  <strong>방 코드:</strong> {currentRoomCode}
                </p>
                <p>
                  <strong>내 ID:</strong> {myUserId}
                </p>
                <p>
                  <strong>닉네임:</strong> {myNickname}
                </p>
                <p>
                  <strong>참가자 수:</strong> {Object.keys(peers).length + 1}명
                </p>
              </div>
            </section>
          )}

          {/* 참가자 목록 */}
          {isConnected && Object.keys(peers).length > 0 && (
            <section style={styles.section}>
              <h2 style={styles.sectionTitle}>👥 참가자 목록</h2>
              <div style={styles.peerList}>
                <div style={styles.peerItem}>
                  <strong>👤 나</strong>
                  <span>{myNickname}</span>
                </div>
                {Object.values(peers).map((peer) => (
                  <div key={peer.id} style={styles.peerItem}>
                    <strong>👥 {peer.nickname}</strong>
                    <span>
                      {peer.stream ? "📹 스트림 수신됨" : "⏳ 연결 중..."}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 참가자 비디오 */}
          {isConnected && Object.keys(peers).length > 0 && (
            <section style={styles.section}>
              <h2 style={styles.sectionTitle}>📹 참가자 비디오</h2>
              {Object.values(peers).map((peer) => (
                <div key={peer.id} style={{ marginBottom: "12px" }}>
                  <p style={styles.videoLabel}>{peer.nickname}</p>
                  {peer.stream ? (
                    <video
                      ref={(el) => {
                        if (el && peer.stream) {
                          el.srcObject = peer.stream;
                        }
                      }}
                      autoPlay
                      playsInline
                      style={styles.video}
                    />
                  ) : (
                    <div style={styles.noStream}>⏳ 연결 중...</div>
                  )}
                </div>
              ))}
            </section>
          )}
        </div>
      </div>

      {/* 사용 가이드 */}
      <section style={styles.guide}>
        <h2 style={styles.sectionTitle}>📖 사용 가이드</h2>
        <ol style={styles.guideList}>
          <li>
            먼저 "스트림 시작" 버튼을 클릭하여 카메라/마이크 권한을 허용하세요.
          </li>
          <li>
            "방 생성" 버튼으로 새 방을 만들거나, 기존 방 코드를 입력하세요.
          </li>
          <li>사용자 ID와 닉네임을 확인하고 "방 입장" 버튼을 클릭하세요.</li>
          <li>
            <strong>다른 브라우저 창/탭</strong>에서 같은 URL로 접속하고, 같은
            방 코드로 입장하세요.
          </li>
          <li>
            두 클라이언트가 자동으로 P2P 연결되고 서로의 비디오가 보입니다.
          </li>
          <li>
            "위치 이동", "준비 상태" 버튼으로 Socket.IO 이벤트를 테스트하세요.
          </li>
        </ol>
      </section>

      {/* 환경 정보 */}
      <section style={styles.envInfo}>
        <h3>🔧 환경 설정</h3>
        <pre style={styles.envCode}>
          {`VITE_USE_MOCK_SIGNALING=${import.meta.env.VITE_USE_MOCK_SIGNALING}
VITE_SIGNALING_URL=${import.meta.env.VITE_SIGNALING_URL}
VITE_API_BASE_URL=${import.meta.env.VITE_API_BASE_URL}`}
        </pre>
      </section>
    </div>
  );
};

// 스타일 정의
const styles: Record<string, React.CSSProperties> = {
  page: {
    padding: "20px",
    maxWidth: "1400px",
    margin: "0 auto",
    backgroundColor: "#f9fafb",
    minHeight: "100vh",
  },
  pageTitle: {
    fontSize: "32px",
    fontWeight: "bold",
    marginBottom: "8px",
    color: "#111827",
  },
  description: {
    fontSize: "14px",
    color: "#6b7280",
    marginBottom: "24px",
    lineHeight: "1.6",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "20px",
    marginBottom: "24px",
  },
  leftPanel: {
    display: "flex",
    flexDirection: "column",
    gap: "16px",
  },
  rightPanel: {
    display: "flex",
    flexDirection: "column",
    gap: "16px",
  },
  section: {
    backgroundColor: "white",
    padding: "20px",
    borderRadius: "8px",
    boxShadow: "0 1px 3px rgba(0, 0, 0, 0.1)",
  },
  sectionTitle: {
    fontSize: "18px",
    fontWeight: "600",
    marginBottom: "8px",
    color: "#111827",
  },
  sectionDesc: {
    fontSize: "13px",
    color: "#6b7280",
    marginBottom: "12px",
  },
  buttonGroup: {
    display: "flex",
    gap: "8px",
    flexWrap: "wrap",
  },
  button: {
    padding: "10px 16px",
    fontSize: "14px",
    fontWeight: "500",
    color: "white",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
    transition: "opacity 0.2s",
  },
  inputGroup: {
    display: "flex",
    flexDirection: "column",
    gap: "12px",
    marginBottom: "12px",
  },
  label: {
    fontSize: "13px",
    fontWeight: "500",
    color: "#374151",
    display: "flex",
    flexDirection: "column",
    gap: "4px",
  },
  input: {
    padding: "8px 12px",
    fontSize: "14px",
    border: "1px solid #d1d5db",
    borderRadius: "6px",
    outline: "none",
  },
  error: {
    marginTop: "8px",
    padding: "8px 12px",
    backgroundColor: "#fee2e2",
    color: "#991b1b",
    borderRadius: "4px",
    fontSize: "13px",
  },
  success: {
    marginTop: "8px",
    padding: "8px 12px",
    backgroundColor: "#d1fae5",
    color: "#065f46",
    borderRadius: "4px",
    fontSize: "13px",
  },
  infoBox: {
    padding: "12px",
    backgroundColor: "#f3f4f6",
    borderRadius: "6px",
    fontSize: "13px",
  },
  peerList: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
  },
  peerItem: {
    display: "flex",
    justifyContent: "space-between",
    padding: "8px 12px",
    backgroundColor: "#f3f4f6",
    borderRadius: "6px",
    fontSize: "13px",
  },
  loopbackGrid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "12px",
    marginTop: "12px",
  },
  videoLabel: {
    fontSize: "12px",
    fontWeight: "500",
    marginBottom: "4px",
    color: "#6b7280",
  },
  video: {
    width: "100%",
    borderRadius: "6px",
    backgroundColor: "#000",
  },
  noStream: {
    width: "100%",
    padding: "40px",
    textAlign: "center" as const,
    backgroundColor: "#f3f4f6",
    borderRadius: "6px",
    color: "#6b7280",
  },
  guide: {
    backgroundColor: "white",
    padding: "20px",
    borderRadius: "8px",
    boxShadow: "0 1px 3px rgba(0, 0, 0, 0.1)",
    marginBottom: "24px",
  },
  guideList: {
    fontSize: "14px",
    lineHeight: "1.8",
    color: "#374151",
    paddingLeft: "20px",
  },
  envInfo: {
    backgroundColor: "#f3f4f6",
    padding: "16px",
    borderRadius: "8px",
  },
  envCode: {
    fontSize: "12px",
    fontFamily: "monospace",
    backgroundColor: "#1f2937",
    color: "#10b981",
    padding: "12px",
    borderRadius: "6px",
    overflow: "auto",
    marginTop: "8px",
  },
};
