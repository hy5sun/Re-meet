package com.comment.webcut.module.signaling.application;

import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Service;

import com.comment.webcut.module.signaling.domain.DisconnectInfo;
import com.comment.webcut.module.signaling.domain.SessionInfo;
import com.comment.webcut.module.signaling.dto.LayerInfo;
import com.comment.webcut.module.signaling.infrastructure.RoomSessionRedisRepository;
import com.comment.webcut.module.signaling.infrastructure.UserSessionData;
import com.corundumstudio.socketio.SocketIOClient;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class RoomSessionManager {

	private final RoomSessionRedisRepository redisRepository;

	// SocketIOClient는 직렬화 불가능하므로 인메모리에 유지
	// roomCode -> userId -> SocketIOClient
	private final Map<String, Map<String, SocketIOClient>> roomClients = new ConcurrentHashMap<>();

	// sessionId -> roomCode 매핑 (disconnect 시 빠른 조회용)
	private final Map<String, String> sessionToRoom = new ConcurrentHashMap<>();

	// sessionId -> userId 매핑 (disconnect 시 빠른 조회용)
	private final Map<String, String> sessionToUser = new ConcurrentHashMap<>();

	public void addSession(String roomCode, String userId, String nickname, String sessionId, SocketIOClient client) {
		// 1. 인메모리에 SocketIOClient 저장
		roomClients.putIfAbsent(roomCode, new ConcurrentHashMap<>());
		roomClients.get(roomCode).put(userId, client);
		sessionToRoom.put(sessionId, roomCode);
		sessionToUser.put(sessionId, userId);

		// 2. Redis에 UserSessionData 저장
		UserSessionData sessionData = UserSessionData.create(userId, sessionId, nickname);
		redisRepository.saveUserSession(roomCode, userId, sessionData);

		log.info("Session added: roomCode={}, userId={}, sessionId={}", roomCode, userId, sessionId);
	}

	public DisconnectInfo removeSession(String sessionId) {
		String roomCode = sessionToRoom.remove(sessionId);
		String userId = sessionToUser.remove(sessionId);

		if (roomCode == null || userId == null) {
			return null;
		}

		// Redis에서 사용자 정보 조회 (닉네임 등)
		UserSessionData userData = redisRepository.getUserSession(roomCode, userId);
		String nickname = userData != null ? userData.getNickname() : null;

		// 인메모리에서 SocketIOClient 제거
		Map<String, SocketIOClient> clients = roomClients.get(roomCode);
		if (clients != null) {
			clients.remove(userId);

			if (clients.isEmpty()) {
				roomClients.remove(roomCode);
				// Redis에서 방 전체 삭제
				redisRepository.deleteRoom(roomCode);
				log.info("Room removed (no participants): roomCode={}", roomCode);
			} else {
				// Redis에서 해당 사용자만 삭제
				redisRepository.removeUserSession(roomCode, userId);
			}
		}

		log.info("Session removed: roomCode={}, userId={}, sessionId={}", roomCode, userId, sessionId);
		return new DisconnectInfo(roomCode, userId, nickname);
	}

	public SessionInfo getExistingSession(String roomCode, String userId) {
		// 인메모리에서 SocketIOClient 확인
		Map<String, SocketIOClient> clients = roomClients.get(roomCode);
		if (clients == null || !clients.containsKey(userId)) {
			return null;
		}

		// Redis에서 세션 데이터 조회
		UserSessionData userData = redisRepository.getUserSession(roomCode, userId);
		if (userData == null) {
			return null;
		}

		SocketIOClient client = clients.get(userId);
		return new SessionInfo(
			userData.getUserId(),
			userData.getSessionId(),
			userData.getNickname(),
			client,
			userData.getReady(),
			userData.getX(),
			userData.getY(),
			userData.getWidth(),
			userData.getHeight());
	}

	public void removeSessionToRoomMapping(String sessionId) {
		sessionToRoom.remove(sessionId);
		sessionToUser.remove(sessionId);
	}

	public SessionInfo removeUserSession(String roomCode, String userId) {
		Map<String, SocketIOClient> clients = roomClients.get(roomCode);
		if (clients == null) {
			return null;
		}

		// Redis에서 사용자 정보 조회
		UserSessionData userData = redisRepository.getUserSession(roomCode, userId);
		if (userData == null) {
			return null;
		}

		// 인메모리에서 제거
		SocketIOClient client = clients.remove(userId);
		if (client != null) {
			sessionToRoom.remove(userData.getSessionId());
			sessionToUser.remove(userData.getSessionId());

			log.info("User session removed (kick): roomCode={}, userId={}, sessionId={}",
				roomCode, userId, userData.getSessionId());

			if (clients.isEmpty()) {
				roomClients.remove(roomCode);
				redisRepository.deleteRoom(roomCode);
				log.info("Room removed (no participants): roomCode={}", roomCode);
			} else {
				redisRepository.removeUserSession(roomCode, userId);
			}

			return new SessionInfo(
				userData.getUserId(),
				userData.getSessionId(),
				userData.getNickname(),
				client,
				userData.getReady(),
				userData.getX(),
				userData.getY(),
				userData.getWidth(),
				userData.getHeight());
		}
		return null;
	}

	public SocketIOClient getClient(String roomCode, String userId) {
		Map<String, SocketIOClient> clients = roomClients.get(roomCode);
		if (clients == null) {
			return null;
		}
		return clients.get(userId);
	}

	public void updateReadyStatus(String roomCode, String userId, Boolean ready) {
		redisRepository.updateUserReady(roomCode, userId, ready);
		log.info("Ready status updated in Redis: roomCode={}, userId={}, ready={}", roomCode, userId, ready);
	}

	public void updateCoordinates(String roomCode, String userId, Double x, Double y) {
		redisRepository.updateUserCoordinates(roomCode, userId, x, y);
	}

	public void updateSize(String roomCode, String userId, Double width, Double height) {
		redisRepository.updateUserSize(roomCode, userId, width, height);
	}

	public int getRoomParticipantCount(String roomCode) {
		Map<String, SocketIOClient> clients = roomClients.get(roomCode);
		return clients != null ? clients.size() : 0;
	}

	// ==================== Room 초기화 ====================

	public void initializeRoomIfNeeded(String roomCode, String hostId) {
		// Redis에 방이 초기화되어 있지 않으면 초기화
		if (!redisRepository.roomExists(roomCode)) {
			redisRepository.initializeRoom(roomCode, hostId);
		}
	}

	public String getHostId(String roomCode) {
		return redisRepository.getHostId(roomCode);
	}

	// ==================== Stage 관리 ====================

	public void updateRoomStage(String roomCode, String stage) {
		redisRepository.saveRoomStage(roomCode, stage);
		log.info("Room stage updated: roomCode={}, stage={}", roomCode, stage);
	}

	public String getRoomStage(String roomCode) {
		return redisRepository.getRoomStage(roomCode);
	}

	// ==================== Layer 관리 ====================

	public void updateLayerOrder(String roomCode, List<LayerInfo> layers) {
		redisRepository.saveLayerOrder(roomCode, layers);
		log.info("Layer order updated in Redis: roomCode={}, layerCount={}", roomCode, layers.size());
	}

	public List<LayerInfo> getLayerOrder(String roomCode) {
		return redisRepository.getLayerOrder(roomCode);
	}

	// ==================== Redis 데이터 조회 ====================

	public UserSessionData getUserSessionData(String roomCode, String userId) {
		return redisRepository.getUserSession(roomCode, userId);
	}

	public Map<String, UserSessionData> getAllUserSessions(String roomCode) {
		return redisRepository.getAllUserSessions(roomCode);
	}
}
