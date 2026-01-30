package com.comment.webcut.common.util;

import java.util.concurrent.TimeUnit;

import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Component;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class RedisUtil {

	private final RedisTemplate<String, Object> redisTemplate;

	/**
	 * 데이터 저장 (key-value)
	 *
	 * @param key
	 * @param value
	 */
	public void setData(String key, Object value) {
		redisTemplate.opsForValue().set(key, value);
	}

	/**
	 * 만료 시간 설정과 함께 데이터 저장 (밀리초 단위)
	 *
	 * @param key
	 * @param value
	 * @param expirationSecond
	 */
	public void setDataWithExpire(String key, Object value, long expirationSecond) {
		redisTemplate.opsForValue().set(key, value, expirationSecond, TimeUnit.MILLISECONDS);
	}

	/**
	 * 데이터 조회
	 *
	 * @param key
	 * @return Object
	 */
	public <T> T getData(String key, Class<T> classType) {
		Object value = redisTemplate.opsForValue().get(key);

		if (value == null)
			return null;

		return classType.cast(value);
	}

	/**
	 * 데이터 삭제
	 *
	 * @param key
	 */
	public void deleteData(String key) {
		redisTemplate.delete(key);
	}
}
