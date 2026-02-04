package com.comment.webcut.module.signaling.infrastructure;

import java.util.*;
import java.util.concurrent.TimeUnit;

import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Repository;

import com.comment.webcut.module.signaling.dto.LayerInfo;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Repository
@RequiredArgsConstructor
public class RoomSessionRedisRepository {

	private final RedisTemplate<String, Object> redisTemplate;
	private final ObjectMapper objectMapper;

	private static final String STAGE_KEY = "room:session:%s:stage";
	private static final String HOST_KEY = "room:session:%s:hostId";
	private static final String USER_KEY = "room:session:%s:users:%s";
	private static final String USERS_PATTERN = "room:session:%s:users:*";
	private static final String LAYERS_KEY = "room:session:%s:layers";
	private static final String ROOM_PATTERN = "room:session:%s:*";

	private static final long ROOM_TTL_HOURS = 24;
	private static final String DEFAULT_STAGE = "waiting-room";

	// ==================== Room Initialize ====================

	public void initializeRoom(String roomCode, String hostId) {
		saveRoomStage(roomCode, DEFAULT_STAGE);
		saveHostId(roomCode, hostId);
		log.info("Room initialized in Redis: roomCode={}, hostId={}, stage={}", roomCode, hostId, DEFAULT_STAGE);
	}

	// ==================== Stage ====================

	public void saveRoomStage(String roomCode, String stage) {
		String key = String.format(STAGE_KEY, roomCode);
		redisTemplate.opsForValue().set(key, stage, ROOM_TTL_HOURS, TimeUnit.HOURS);
		log.debug("Saved room stage: roomCode={}, stage={}", roomCode, stage);
	}

	// ==================== HostId ====================

	public void saveHostId(String roomCode, String hostId) {
		String key = String.format(HOST_KEY, roomCode);
		redisTemplate.opsForValue().set(key, hostId, ROOM_TTL_HOURS, TimeUnit.HOURS);
		log.debug("Saved hostId: roomCode={}, hostId={}", roomCode, hostId);
	}

	public String getHostId(String roomCode) {
		String key = String.format(HOST_KEY, roomCode);
		Object value = redisTemplate.opsForValue().get(key);
		return value != null ? value.toString() : null;
	}

	public String getRoomStage(String roomCode) {
		String key = String.format(STAGE_KEY, roomCode);
		Object value = redisTemplate.opsForValue().get(key);
		return value != null ? value.toString() : null;
	}

	// ==================== User Session ====================

	public void saveUserSession(String roomCode, String userId, UserSessionData data) {
		String key = String.format(USER_KEY, roomCode, userId);
		redisTemplate.opsForValue().set(key, data, ROOM_TTL_HOURS, TimeUnit.HOURS);
		log.debug("Saved user session: roomCode={}, userId={}", roomCode, userId);
	}

	public UserSessionData getUserSession(String roomCode, String userId) {
		String key = String.format(USER_KEY, roomCode, userId);
		Object value = redisTemplate.opsForValue().get(key);
		if (value == null) {
			return null;
		}
		return objectMapper.convertValue(value, UserSessionData.class);
	}

	public void removeUserSession(String roomCode, String userId) {
		String key = String.format(USER_KEY, roomCode, userId);
		redisTemplate.delete(key);
		log.debug("Removed user session: roomCode={}, userId={}", roomCode, userId);
	}

	public Map<String, UserSessionData> getAllUserSessions(String roomCode) {
		String pattern = String.format(USERS_PATTERN, roomCode);
		Set<String> keys = redisTemplate.keys(pattern);

		if (keys == null || keys.isEmpty()) {
			return Collections.emptyMap();
		}

		Map<String, UserSessionData> result = new HashMap<>();
		for (String key : keys) {
			String userId = extractUserIdFromKey(key, roomCode);
			Object value = redisTemplate.opsForValue().get(key);
			if (value != null) {
				UserSessionData data = objectMapper.convertValue(value, UserSessionData.class);
				result.put(userId, data);
			}
		}
		return result;
	}

	public void updateUserReady(String roomCode, String userId, Boolean ready) {
		UserSessionData data = getUserSession(roomCode, userId);
		if (data != null) {
			data.setReady(ready);
			saveUserSession(roomCode, userId, data);
			log.debug("Updated user ready: roomCode={}, userId={}, ready={}", roomCode, userId, ready);
		}
	}

	public void updateUserCoordinates(String roomCode, String userId, Double x, Double y) {
		UserSessionData data = getUserSession(roomCode, userId);
		if (data != null) {
			data.setX(x);
			data.setY(y);
			saveUserSession(roomCode, userId, data);
		}
	}

	public void updateUserSize(String roomCode, String userId, Double width, Double height) {
		UserSessionData data = getUserSession(roomCode, userId);
		if (data != null) {
			data.setWidth(width);
			data.setHeight(height);
			saveUserSession(roomCode, userId, data);
		}
	}

	// ==================== Layers (z-index) ====================

	public void saveLayerOrder(String roomCode, List<LayerInfo> layers) {
		String key = String.format(LAYERS_KEY, roomCode);
		redisTemplate.opsForValue().set(key, layers, ROOM_TTL_HOURS, TimeUnit.HOURS);
		log.debug("Saved layer order: roomCode={}, layers={}", roomCode, layers.size());
	}

	public List<LayerInfo> getLayerOrder(String roomCode) {
		String key = String.format(LAYERS_KEY, roomCode);
		Object value = redisTemplate.opsForValue().get(key);
		if (value == null) {
			return Collections.emptyList();
		}
		return objectMapper.convertValue(value, new TypeReference<List<LayerInfo>>() {});
	}

	// ==================== Room Cleanup ====================

	public void deleteRoom(String roomCode) {
		String pattern = String.format(ROOM_PATTERN, roomCode);
		Set<String> keys = redisTemplate.keys(pattern);
		if (keys != null && !keys.isEmpty()) {
			redisTemplate.delete(keys);
			log.info("Deleted room from Redis: roomCode={}, keysDeleted={}", roomCode, keys.size());
		}
	}

	public boolean roomExists(String roomCode) {
		String key = String.format(STAGE_KEY, roomCode);
		return Boolean.TRUE.equals(redisTemplate.hasKey(key));
	}

	// ==================== Helper ====================

	private String extractUserIdFromKey(String key, String roomCode) {
		String prefix = String.format("room:session:%s:users:", roomCode);
		return key.substring(prefix.length());
	}
}
