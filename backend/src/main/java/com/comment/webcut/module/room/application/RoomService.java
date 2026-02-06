package com.comment.webcut.module.room.application;

import static com.comment.webcut.common.exception.value.ErrorCode.ROOM_NOT_FOUND;

import java.util.List;
import java.util.Optional;
import java.util.Random;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.comment.webcut.common.exception.BusinessException;
import com.comment.webcut.module.room.domain.Room;
import com.comment.webcut.module.room.domain.RoomParticipant;
import com.comment.webcut.module.room.domain.value.RoomStatus;
import com.comment.webcut.module.room.dto.request.CreateRoomRequest;
import com.comment.webcut.module.room.dto.response.RoomResponse;
import com.comment.webcut.module.room.infrastructure.RoomParticipantRepository;
import com.comment.webcut.module.room.infrastructure.RoomRepository;
import com.comment.webcut.module.video.application.VideoService;
import com.comment.webcut.module.video.domain.value.VideoStatus;
import com.comment.webcut.module.video.dto.response.VideoGenerateResponse;
import com.comment.webcut.module.video.infrastructure.VideoRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class RoomService {

	private final RoomRepository roomRepository;
	private final RoomParticipantRepository participantRepository;
	private final VideoService videoService;
	private final VideoRepository videoRepository;

	/**
	 * 방 생성
	 *
	 * [변경] videoId 분기 처리 추가
	 * - 기존: 무조건 videoService.generateVideo()를 호출해서 새 영상을 생성했음
	 * - 변경: 프론트에서 선택한 videoId가 있으면 그 영상을 그대로 재사용
	 *
	 * 왜 이렇게 바꿨는가:
	 * - AI 영상 생성에 시간이 오래 걸림 (Veo3 → 크롭 → 배경제거 → 분할 → 업로드)
	 * - 매번 대기실 입장할 때마다 새로 만드는 건 비효율적
	 * - 프론트에서 모달을 통해 기존 영상 목록에서 선택하거나, "포즈 추가하기"로 새로 생성 가능
	 * - videoId가 null이면 기존 동작과 100% 동일 (하위 호환)
	 */
	@Transactional
	public RoomResponse createRoom(UUID hostId, CreateRoomRequest request) {
		UUID videoId;
		VideoStatus videoStatus;

		if (request.videoId() != null) {
			// [영상 재사용] 프론트 모달에서 이미 COMPLETED된 영상을 선택한 경우
			// → generateVideo()를 호출하지 않고, DB에서 해당 영상의 상태만 조회
			videoId = request.videoId();
			videoStatus = getVideoStatus(videoId);
		} else {
			// [새 영상 생성] videoId가 없으면 기존 로직 그대로 실행
			// → FastAPI로 비동기 영상 생성 요청 → PROCESSING 상태로 시작
			VideoGenerateResponse videoResponse = videoService.generateVideo(hostId, request.avatarId());
			videoId = videoResponse.videoId();
			videoStatus = videoResponse.status();
		}

		// 6자리 랜덤 방 코드 생성
		String roomCode = generateRoomCode();

		// 방 생성
		Room room = Room.builder()
			.hostId(hostId)
			.roomCode(roomCode)
			.videoId(videoId)
			.backgroundPreviewId(request.backgroundPreviewId())
			.totalCuts(request.totalCuts())
			.status(RoomStatus.WAITING)
			.build();

		Room savedRoom = roomRepository.save(room);

		// 방장 참가자는 웹소켓 join 시 추가됨 (자동 추가 제거)

		log.info("Room created: roomCode={}, hostId={}, videoId={}", roomCode, hostId, videoId);

		return RoomResponse.from(savedRoom, List.of(), videoStatus);
	}

	public RoomResponse getRoomByCode(String roomCode) {
		Room room = roomRepository
			.findByRoomCode(roomCode)
			.orElseThrow(() -> new BusinessException(ROOM_NOT_FOUND));

		VideoStatus videoStatus = getVideoStatus(room.getVideoId());
		return RoomResponse.from(room, participantRepository.findByRoomId(room.getId()), videoStatus);
	}

	public RoomResponse getRoomById(UUID roomId) {
		Room room = roomRepository.findById(roomId).orElseThrow(() -> new BusinessException(ROOM_NOT_FOUND));

		VideoStatus videoStatus = getVideoStatus(room.getVideoId());
		return RoomResponse.from(room, participantRepository.findByRoomId(room.getId()), videoStatus);
	}

	@Transactional
	public RoomParticipant addParticipant(String roomCode, UUID memberId, String nickname) {
		Room room = roomRepository
			.findByRoomCode(roomCode)
			.orElseThrow(() -> new BusinessException(ROOM_NOT_FOUND));

		// 이미 참가한 경우 기존 참가자 반환
		return participantRepository
			.findByRoomIdAndMemberId(room.getId(), memberId)
			.orElseGet(
				() -> {
					RoomParticipant participant = RoomParticipant.builder()
						.roomId(room.getId())
						.memberId(memberId)
						.nickname(nickname)
						.ready(false)
						.connected(true)
						.build();

					RoomParticipant saved = participantRepository.save(participant);
					log.info(
						"Participant added: roomCode={}, memberId={}, nickname={}",
						roomCode,
						memberId,
						nickname);
					return saved;
				});
	}

	public Optional<Room> findRoomByCode(String roomCode) {
		return roomRepository.findByRoomCode(roomCode);
	}

	public long countParticipants(UUID roomId) {
		return participantRepository.countByRoomId(roomId);
	}

	public Optional<RoomParticipant> findParticipant(String roomCode, UUID memberId) {
		return roomRepository.findByRoomCode(roomCode)
			.flatMap(room -> participantRepository.findByRoomIdAndMemberId(room.getId(), memberId));
	}

	public List<RoomParticipant> getParticipantsForRoom(String roomCode) {
		Room room = roomRepository
			.findByRoomCode(roomCode)
			.orElseThrow(() -> new BusinessException(ROOM_NOT_FOUND));
		return participantRepository.findByRoomId(room.getId());
	}

	@Transactional
	public void updateParticipantConnection(String roomCode, UUID memberId, boolean connected) {
		Room room = roomRepository
			.findByRoomCode(roomCode)
			.orElseThrow(() -> new BusinessException(ROOM_NOT_FOUND));

		participantRepository
			.findByRoomIdAndMemberId(room.getId(), memberId)
			.ifPresent(participant -> {
				if (connected) {
					participant.connect();
				} else {
					participant.disconnect();
				}
				log.info(
					"Participant connection updated: roomCode={}, memberId={}, connected={}",
					roomCode,
					memberId,
					connected);
			});
	}

	@Transactional
	public void updateParticipantReady(String roomCode, UUID memberId, boolean ready) {
		Room room = roomRepository
			.findByRoomCode(roomCode)
			.orElseThrow(() -> new BusinessException(ROOM_NOT_FOUND));

		participantRepository
			.findByRoomIdAndMemberId(room.getId(), memberId)
			.ifPresent(participant -> {
				participant.updateReady(ready);
				log.info(
					"Participant ready updated: roomCode={}, memberId={}, ready={}",
					roomCode,
					memberId,
					ready);
			});
	}

	@Transactional
	public void removeParticipant(String roomCode, UUID memberId) {
		Room room = roomRepository
			.findByRoomCode(roomCode)
			.orElseThrow(() -> new BusinessException(ROOM_NOT_FOUND));

		participantRepository.deleteByRoomIdAndMemberId(room.getId(), memberId);
		log.info("Participant removed: roomCode={}, memberId={}", roomCode, memberId);
	}

	@Transactional
	public void updateBackgroundPreview(UUID roomId, UUID backgroundPreviewId) {
		Room room = roomRepository.findById(roomId)
			.orElseThrow(() -> new BusinessException(ROOM_NOT_FOUND));
		room.updateBackgroundPreview(backgroundPreviewId);
	}

	private String generateRoomCode() {
		Random random = new Random();
		String roomCode;
		do {
			roomCode = String.format("%06d", random.nextInt(1000000));
		} while (roomRepository.findByRoomCode(roomCode).isPresent());
		return roomCode;
	}

	private VideoStatus getVideoStatus(UUID videoId) {
		if (videoId == null) {
			return null;
		}
		return videoRepository.findById(videoId)
			.map(video -> video.getStatus())
			.orElse(null);
	}
}
