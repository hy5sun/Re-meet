package com.comment.webcut.module.signaling.application;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.comment.webcut.module.room.application.RoomService;
import com.comment.webcut.module.room.domain.Room;
import com.comment.webcut.module.room.domain.RoomParticipant;
import com.comment.webcut.module.room.domain.value.RoomStatus;
import com.comment.webcut.module.signaling.domain.DisconnectInfo;
import com.comment.webcut.module.signaling.domain.JoinResult;
import com.comment.webcut.module.signaling.domain.KickResult;
import com.comment.webcut.module.signaling.domain.SessionInfo;
import com.comment.webcut.module.signaling.dto.LayerInfo;
import com.comment.webcut.module.signaling.dto.request.GenericEventRequest;
import com.comment.webcut.module.signaling.dto.request.JoinRoomRequest;
import com.comment.webcut.module.signaling.dto.request.KickParticipantRequest;
import com.comment.webcut.module.signaling.dto.request.MoveCoordinateRequest;
import com.comment.webcut.module.signaling.dto.request.ReadyStatusRequest;
import com.comment.webcut.module.signaling.dto.request.SignalMessage;
import com.comment.webcut.module.signaling.dto.request.ZIndexUpdateRequest;
import com.comment.webcut.module.signaling.dto.response.RoomSessionResponse;
import com.comment.webcut.module.signaling.infrastructure.UserSessionData;
import com.corundumstudio.socketio.SocketIOClient;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class SignalingService {

	private static final int MAX_PARTICIPANTS = 3;

	private final RoomSessionManager roomSessionManager;
	private final RoomService roomService;

	private final ConcurrentHashMap<String, Object> roomLocks = new ConcurrentHashMap<>();

	@Transactional
	public JoinResult joinRoom(JoinRoomRequest request, String sessionId, SocketIOClient client) {
		String roomCode = request.getRoomCode();
		String userId = request.getUserId();
		String nickname = request.getNickname();

		// 1. 방 존재 여부 확인
		Optional<Room> roomOpt = roomService.findRoomByCode(roomCode);
		if (roomOpt.isEmpty()) {
			return new JoinResult(JoinResult.Status.ROOM_NOT_FOUND, "존재하지 않는 방입니다.", null);
		}
		Room room = roomOpt.get();

		// 2. 방 상태 확인 (WAITING만 입장 가능)
		if (room.getStatus() != RoomStatus.WAITING) {
			return new JoinResult(
				JoinResult.Status.INVALID_ROOM_STATUS,
				"현재 입장할 수 없는 방입니다. (상태: " + room.getStatus() + ")",
				null);
		}

		// 3. 재연결 감지 — 인메모리 세션이 남아있는 경우 (소켓을 끊지 않고 새 소켓으로 접속)
		SessionInfo existingSession = roomSessionManager.getExistingSession(roomCode, userId);
		if (existingSession != null) {
			return handleReconnect(existingSession, roomCode, userId, nickname, sessionId, client, room);
		}

		// 3.5. 재연결 감지 — 인메모리 세션은 없지만 DB에 참가자 레코드가 남아있는 경우 (소켓 끊고 재접속)
		Optional<RoomParticipant> existingParticipant = roomService.findParticipant(roomCode, UUID.fromString(userId));
		if (existingParticipant.isPresent()) {
			roomService.updateParticipantConnection(roomCode, UUID.fromString(userId), true);
			roomSessionManager.addSession(roomCode, userId, nickname, sessionId, client);
			client.joinRoom(roomCode);

			log.info("User reconnected (from DB): roomCode={}, userId={}", roomCode, userId);
			List<JoinResult.ParticipantInfo> participants = buildParticipantList(roomCode, room);
			String currentStage = roomSessionManager.getRoomStage(roomCode);
			List<LayerInfo> layers = roomSessionManager.getLayerOrder(roomCode);
			return new JoinResult(JoinResult.Status.RECONNECTED, "재연결 성공", participants, currentStage, layers);
		}

		// 4. 인원 제한 확인 + 참가자 추가 (per-room lock으로 레이스컨디션 방지)
		Object lock = roomLocks.computeIfAbsent(roomCode, k -> new Object());
		synchronized (lock) {
			long currentCount = roomService.countParticipants(room.getId());
			if (currentCount >= MAX_PARTICIPANTS) {
				return new JoinResult(JoinResult.Status.ROOM_FULL, "방 인원이 가득 찼습니다.", null);
			}

			// 5. 정상 join
			roomService.addParticipant(roomCode, UUID.fromString(userId), nickname);
			roomSessionManager.addSession(roomCode, userId, nickname, sessionId, client);
			client.joinRoom(roomCode);

			// 6. Redis 방 초기화 (첫 참가자 = 방장일 때만 실행)
			roomSessionManager.initializeRoomIfNeeded(roomCode, room.getHostId().toString());
		}

		log.info("User joined: roomCode={}, userId={}", roomCode, userId);
		List<JoinResult.ParticipantInfo> participants = buildParticipantList(roomCode, room);
		String currentStage = roomSessionManager.getRoomStage(roomCode);
		List<LayerInfo> layers = roomSessionManager.getLayerOrder(roomCode);
		return new JoinResult(JoinResult.Status.SUCCESS, "입장 성공", participants, currentStage, layers);
	}

	private JoinResult handleReconnect(SessionInfo existingSession, String roomCode, String userId,
		String nickname, String sessionId, SocketIOClient client, Room room) {

		// 기존 소켓 연결 끊기
		SocketIOClient oldClient = existingSession.getClient();
		if (oldClient != null && oldClient.isChannelOpen()) {
			String oldSessionId = existingSession.getSessionId();
			// old session의 @OnDisconnect에서 broadcast 방지를 위해 매핑만 먼저 제거
			roomSessionManager.removeSessionToRoomMapping(oldSessionId);
			oldClient.disconnect();
		}

		// 새 세션 등록
		roomSessionManager.addSession(roomCode, userId, nickname, sessionId, client);
		client.joinRoom(roomCode);

		// DB 연결 상태 업데이트
		roomService.updateParticipantConnection(roomCode, UUID.fromString(userId), true);

		log.info("User reconnected: roomCode={}, userId={}", roomCode, userId);
		List<JoinResult.ParticipantInfo> participants = buildParticipantList(roomCode, room);
		String currentStage = roomSessionManager.getRoomStage(roomCode);
		List<LayerInfo> layers = roomSessionManager.getLayerOrder(roomCode);
		return new JoinResult(JoinResult.Status.RECONNECTED, "재연결 성공", participants, currentStage, layers);
	}

	@Transactional
	public DisconnectInfo handleDisconnect(String sessionId) {
		DisconnectInfo info = roomSessionManager.removeSession(sessionId);
		if (info != null) {
			try {
				roomService.updateParticipantConnection(
					info.getRoomCode(),
					UUID.fromString(info.getUserId()),
					false);
			} catch (Exception e) {
				log.error("Failed to update DB connection status on disconnect: userId={}, error={}",
					info.getUserId(), e.getMessage());
			}
		}
		return info;
	}

	private List<JoinResult.ParticipantInfo> buildParticipantList(String roomCode, Room room) {
		List<RoomParticipant> dbParticipants = roomService.getParticipantsForRoom(roomCode);
		// Redis에서 실시간 상태 조회
		Map<String, UserSessionData> redisSessions = roomSessionManager.getAllUserSessions(roomCode);

		return dbParticipants.stream()
			.map(p -> {
				String oderId = p.getMemberId().toString();
				// Redis에서 실시간 상태 가져오기 (없으면 DB 값 사용)
				UserSessionData redisData = redisSessions.get(oderId);

				return JoinResult.ParticipantInfo.builder()
					.userId(oderId)
					.nickname(p.getNickname())
					.isHost(p.getMemberId().equals(room.getHostId()))
					.ready(redisData != null ? redisData.getReady() : p.getReady())
					.connected(p.getConnected())
					.x(redisData != null ? redisData.getX() : 0.0)
					.y(redisData != null ? redisData.getY() : 0.0)
					.width(redisData != null ? redisData.getWidth() : 1.0)
					.height(redisData != null ? redisData.getHeight() : 1.0)
					.build();
			})
			.toList();
	}

	@Transactional
	public KickResult kickParticipant(KickParticipantRequest request) {
		String roomCode = request.getRoomCode();
		String requesterId = request.getRequesterId();
		String targetUserId = request.getTargetUserId();

		// 1. 방 존재 확인
		Optional<Room> roomOpt = roomService.findRoomByCode(roomCode);
		if (roomOpt.isEmpty()) {
			return new KickResult(KickResult.Status.ROOM_NOT_FOUND, "존재하지 않는 방입니다.", targetUserId, null, null);
		}
		Room room = roomOpt.get();

		// 2. 요청자가 방장인지 확인
		if (!room.getHostId().toString().equals(requesterId)) {
			return new KickResult(KickResult.Status.NOT_HOST, "방장만 강제퇴장시킬 수 있습니다.", targetUserId, null, null);
		}

		// 3. 인메모리 세션 제거
		SessionInfo kickedSession = roomSessionManager.removeUserSession(roomCode, targetUserId);
		String nickname = kickedSession != null ? kickedSession.getNickname() : null;
		SocketIOClient targetClient = kickedSession != null ? kickedSession.getClient() : null;

		// 4. DB 참가자 삭제
		roomService.removeParticipant(roomCode, UUID.fromString(targetUserId));

		log.info("User kicked: roomCode={}, targetUserId={}, by={}", roomCode, targetUserId, requesterId);
		return new KickResult(KickResult.Status.SUCCESS, "강제퇴장 성공", targetUserId, nickname, targetClient);
	}

	public void forwardSignal(SignalMessage message, String eventType) {
		SocketIOClient targetClient = roomSessionManager.getClient(message.getRoomCode(), message.getTargetId());

		if (targetClient != null) {
			targetClient.sendEvent(eventType, message);
			log.info("{} forwarded: roomCode={}, sender={}, target={}",
				eventType.toUpperCase(), message.getRoomCode(), message.getSenderId(), message.getTargetId());
		} else {
			log.warn("{} failed - target not found: roomCode={}, target={}",
				eventType.toUpperCase(), message.getRoomCode(), message.getTargetId());
		}
	}

	@Transactional
	public void updateReadyStatus(ReadyStatusRequest request) {
		String roomCode = request.getRoomCode();
		String oderId = request.getUserId();
		Boolean ready = request.getReady();

		// 1. Redis 업데이트
		roomSessionManager.updateReadyStatus(roomCode, oderId, ready);

		// 2. DB 업데이트
		try {
			roomService.updateParticipantReady(roomCode, UUID.fromString(oderId), ready);
		} catch (Exception e) {
			log.error("Failed to update ready status in DB: roomCode={}, userId={}, error={}",
				roomCode, oderId, e.getMessage());
		}

		log.info("Ready status updated (Redis + DB): roomCode={}, userId={}, ready={}",
			roomCode, oderId, ready);
	}

	public void handleStageChange(String roomCode, Object payload) {
		if (payload instanceof Map) {
			@SuppressWarnings("unchecked") Map<String, Object> payloadMap = (Map<String, Object>)payload;
			Object stageObj = payloadMap.get("stage");
			if (stageObj != null) {
				String stage = stageObj.toString();
				roomSessionManager.updateRoomStage(roomCode, stage);
				log.info("Room stage saved to Redis: roomCode={}, stage={}", roomCode, stage);
			}
		}
	}

	public String getRoomStage(String roomCode) {
		return roomSessionManager.getRoomStage(roomCode);
	}

	public List<LayerInfo> getRoomLayers(String roomCode) {
		return roomSessionManager.getLayerOrder(roomCode);
	}

	public void updateCoordinates(MoveCoordinateRequest request) {
		roomSessionManager.updateCoordinates(
			request.getRoomCode(),
			request.getUserId(),
			request.getX(),
			request.getY());
	}

	public void updateSize(String roomCode, String userId, Double width, Double height) {
		roomSessionManager.updateSize(roomCode, userId, width, height);
	}

	public void updateLayerOrder(ZIndexUpdateRequest request) {
		roomSessionManager.updateLayerOrder(request.getRoomCode(), request.getLayers());
	}

	public int getRoomParticipantCount(String roomCode) {
		return roomSessionManager.getRoomParticipantCount(roomCode);
	}

	public RoomSessionResponse getRoomSessionInfo(String roomCode) {
		// 방 존재 여부 확인 (DB)
		Optional<Room> roomOpt = roomService.findRoomByCode(roomCode);
		if (roomOpt.isEmpty()) {
			return null;
		}
		Room room = roomOpt.get();

		// Redis에서 실시간 상태 조회
		String hostId = roomSessionManager.getHostId(roomCode);
		String currentStage = roomSessionManager.getRoomStage(roomCode);
		List<LayerInfo> layers = roomSessionManager.getLayerOrder(roomCode);
		Map<String, UserSessionData> redisSessions = roomSessionManager.getAllUserSessions(roomCode);

		// Redis 세션 데이터로 참가자 목록 생성 (웹소켓 연결된 참가자만)
		String finalHostId = hostId != null ? hostId : room.getHostId().toString();
		List<RoomSessionResponse.ParticipantInfo> participants = redisSessions.values().stream()
			.map(redisData -> RoomSessionResponse.ParticipantInfo.builder()
				.userId(redisData.getUserId())
				.nickname(redisData.getNickname())
				.host(redisData.getUserId().equals(finalHostId))
				.ready(redisData.getReady())
				.connected(true)
				.x(redisData.getX())
				.y(redisData.getY())
				.width(redisData.getWidth())
				.height(redisData.getHeight())
				.build())
			.toList();

		return RoomSessionResponse.builder()
			.hostId(finalHostId)
			.currentStage(currentStage)
			.participants(participants)
			.layers(layers)
			.build();
	}

	public void forwardGenericEvent(GenericEventRequest request) {
		SocketIOClient targetClient = roomSessionManager.getClient(request.getRoomCode(), request.getTargetId());

		if (targetClient != null) {
			targetClient.sendEvent(request.getEventType(), request);
			log.info("Generic event forwarded: eventType={}, roomCode={}, sender={}, target={}",
				request.getEventType(), request.getRoomCode(), request.getSenderId(), request.getTargetId());
		} else {
			log.warn("Generic event failed - target not found: eventType={}, roomCode={}, target={}",
				request.getEventType(), request.getRoomCode(), request.getTargetId());
		}
	}
}
