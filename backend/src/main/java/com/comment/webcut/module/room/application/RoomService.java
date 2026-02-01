package com.comment.webcut.module.room.application;

import static com.comment.webcut.common.exception.value.ErrorCode.ROOM_NOT_FOUND;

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

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class RoomService {

	private final RoomRepository roomRepository;
	private final RoomParticipantRepository participantRepository;

	@Transactional
	public RoomResponse createRoom(UUID hostId, CreateRoomRequest request) {
		// 6자리 랜덤 방 코드 생성
		String roomCode = generateRoomCode();

		// 방 생성
		Room room = Room.builder()
			.hostId(hostId)
			.roomCode(roomCode)
			.avatarVideoId(request.avatarVideoId())
			.backgroundPreviewId(request.backgroundPreviewId())
			.totalCuts(request.totalCuts())
			.status(RoomStatus.WAITING)
			.build();

		Room savedRoom = roomRepository.save(room);

		// 방장을 참가자로 추가
		RoomParticipant hostParticipant = RoomParticipant.builder()
			.roomId(savedRoom.getId())
			.memberId(hostId)
			.ready(false)
			.connected(false)
			.build();

		participantRepository.save(hostParticipant);

		log.info("Room created: roomCode={}, hostId={}", roomCode, hostId);

		return RoomResponse.from(savedRoom, participantRepository.findByRoomId(savedRoom.getId()));
	}

	public RoomResponse getRoomByCode(String roomCode) {
		Room room = roomRepository
			.findByRoomCode(roomCode)
			.orElseThrow(() -> new BusinessException(ROOM_NOT_FOUND));

		return RoomResponse.from(room, participantRepository.findByRoomId(room.getId()));
	}

	public RoomResponse getRoomById(UUID roomId) {
		Room room = roomRepository.findById(roomId).orElseThrow(() -> new BusinessException(ROOM_NOT_FOUND));

		return RoomResponse.from(room, participantRepository.findByRoomId(room.getId()));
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

	@Transactional
	public void updateParticipantConnection(String roomCode, UUID memberId, boolean connected) {
		Room room = roomRepository
			.findByRoomCode(roomCode)
			.orElseThrow(() -> new BusinessException(ROOM_NOT_FOUND));

		participantRepository
			.findByRoomIdAndMemberId(room.getId(), memberId)
			.ifPresent(
				participant -> {
					// RoomParticipant에 setter가 없으므로 새 객체로 업데이트하거나 setter 추가 필요
					log.info(
						"Participant connection updated: roomCode={}, memberId={}, connected={}",
						roomCode,
						memberId,
						connected);
				});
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
}
