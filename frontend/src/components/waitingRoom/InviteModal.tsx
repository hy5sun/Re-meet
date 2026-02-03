import { useState } from "react";
import Button from "@/components/common/Button";
import { X, Search } from "lucide-react";
import { useRoomStore } from "@/stores/useRoomStore";
import { useSessionStore } from "@/stores/useSessionStore";
import { useWebRTCStore } from "@/stores/useWebRTCStore";
import { searchUsers } from "@/api/userService";
import { sendInvitation } from "@/api/roomService";

interface InviteModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface SearchResult {
  id: string;
  nickname: string;
}

export default function InviteModal({ isOpen, onClose }: InviteModalProps) {
  // ✅ 컴포넌트 안으로 이동
  const { isHost, myUserId, roomInfo, participantCount, isFull } =
    useRoomStore();
  const { roomCode } = useSessionStore();
  const signalingService = useWebRTCStore((s) => s.signalingService);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [invitedUsers, setInvitedUsers] = useState<Set<string>>(new Set());

  const maxUsers = 3;
  const canInvite = !isFull();

  /**
   * 강퇴 (방장만) - ✅ 컴포넌트 안으로 이동
   */
  const handleKick = (targetId: string, nickname: string) => {
    if (!isHost()) {
      alert("방장만 강퇴할 수 있습니다.");
      return;
    }
    if (!signalingService) {
      alert("시그널링 연결이 없습니다.");
      return;
    }
    if (targetId === myUserId) {
      alert("자기 자신은 강퇴할 수 없습니다.");
      return;
    }
    signalingService.sendKick(targetId, (ack) => {
      if (ack.success) {
        alert(`${nickname}님을 강퇴했습니다.`);
      } else {
        alert(`강퇴 실패: ${ack.reason || ack.message || "알 수 없음"}`);
      }
    });
  };

  /**
   * 사용자 검색
   */
  const handleSearch = async () => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      alert("검색어를 입력하세요.");
      return;
    }

    setIsSearching(true);
    try {
      const result = await searchUsers(trimmed);
      const results = Array.isArray(result) ? result : [result];
      setSearchResults(results);

      if (results.length === 0) {
        alert("검색 결과가 없습니다.");
      }
    } catch (error) {
      console.error("검색 실패:", error);
      alert("사용자 검색에 실패했습니다.");
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  /**
   * 초대 보내기
   */
  const handleInvite = async (targetMemberId: string, nickname: string) => {
    if (!roomCode) {
      alert("방 정보가 없습니다.");
      return;
    }

    if (isFull()) {
      alert(`방 인원이 가득 찼습니다. (${maxUsers}/${maxUsers}명)`);
      return;
    }

    try {
      const data = await sendInvitation(roomCode, targetMemberId);

      alert(
        `${nickname}님에게 초대를 보냈습니다.\n만료 시간: ${new Date(data.expiresAt).toLocaleString()}`,
      );

      setInvitedUsers((prev) => new Set(prev).add(targetMemberId));
    } catch (error: unknown) {
      console.error("초대 실패:", error);

      switch ((error as Error).message) {
        case "DUPLICATE_INVITATION":
          alert("이미 초대를 보낸 사용자입니다.");
          break;
        case "ALREADY_PARTICIPANT":
          alert("이미 방에 참여 중인 사용자입니다.");
          break;
        case "ROOM_FULL":
          alert("방 인원이 가득 찼습니다.");
          break;
        case "UNAUTHORIZED":
          alert("초대 권한이 없습니다. (방장만 초대 가능)");
          break;
        default:
          alert("초대 보내기에 실패했습니다.");
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 flex items-center justify-center z-100 bg-black/50"
      onClick={onClose}
    >
      {/* 나머지 JSX는 동일 */}
      <div
        className="bg-white/90 backdrop-blur-3xl rounded-4xl p-6 w-full max-w-xl shadow-2xl relative border border-white/70"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-8 right-10 text-zinc-400 hover:text-zinc-600 transition-colors"
        >
          <X className="w-8 h-8" />
        </button>

        <h2 className="text-[#3b82f6] text-2xl font-black mb-6 text-center uppercase tracking-tight">
          친구 초대하기
        </h2>

        <div className="mb-4 p-3 bg-blue-50 rounded-xl">
          <p className="text-sm text-zinc-700">
            현재 인원:{" "}
            <span className="font-bold text-[#3b82f6]">
              {participantCount()}/{maxUsers}명
            </span>
          </p>
        </div>

        <div className="space-y-4 mb-6">
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="닉네임을 입력하세요"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSearch();
              }}
              className="flex-1 p-4 rounded-2xl bg-white/50 border text-black border-zinc-200 focus:outline-none focus:ring-2 focus:ring-blue-400 text-lg placeholder:text-zinc-400"
            />
            <button
              onClick={handleSearch}
              disabled={isSearching || !canInvite}
              className="px-6 py-4 bg-[#3b82f6] text-white rounded-2xl hover:bg-blue-500 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-bold flex items-center gap-2"
            >
              <Search size={20} />
              {isSearching ? "검색 중..." : "검색"}
            </button>
          </div>

          {searchResults.length > 0 && (
            <div className="space-y-2 max-h-60 overflow-y-auto">
              <h3 className="text-sm font-bold text-zinc-600 mb-2">
                검색 결과
              </h3>
              {searchResults.map((user) => {
                const isInvited = invitedUsers.has(user.id);
                const isParticipant = roomInfo?.participants.some(
                  (p) => p.id === user.id,
                );

                return (
                  <div
                    key={user.id}
                    className="flex items-center justify-between p-3 bg-white rounded-xl shadow-sm border border-zinc-100"
                  >
                    <span className="font-bold text-zinc-700">
                      {user.nickname}
                    </span>
                    <button
                      onClick={() => handleInvite(user.id, user.nickname)}
                      disabled={isInvited || isParticipant || !canInvite}
                      className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-sm font-bold transition-colors"
                    >
                      {isParticipant
                        ? "참여 중"
                        : isInvited
                          ? "초대됨"
                          : "초대"}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="mb-6">
          <h3 className="text-sm font-bold text-zinc-600 mb-2">현재 참가자</h3>
          <div className="flex gap-2 flex-wrap">
            {roomInfo?.participants.map((participant) => (
              <div
                key={participant.id}
                className="flex items-center gap-2 px-4 py-2 bg-blue-50 rounded-full border border-blue-200 font-bold text-zinc-700 text-sm"
              >
                {participant.nickname}
                {participant.isHost && " 👑"}
                {isHost() && participant.id !== myUserId && (
                  <button
                    className="ml-2 px-2 py-1 bg-red-100 text-red-600 rounded hover:bg-red-200 text-xs font-bold"
                    onClick={() =>
                      handleKick(participant.id, participant.nickname)
                    }
                  >
                    강퇴
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="flex gap-4 justify-center">
          <Button
            variant="secondary"
            className="rounded-full px-12 py-4 bg-white border-zinc-200 font-bold text-lg"
            onClick={onClose}
          >
            닫기
          </Button>
        </div>

        {!canInvite && (
          <p className="mt-4 text-center text-sm text-red-500 font-bold">
            ⚠️ 방 인원이 가득 찼습니다. ({maxUsers}/{maxUsers}명)
          </p>
        )}
      </div>
    </div>
  );
}
