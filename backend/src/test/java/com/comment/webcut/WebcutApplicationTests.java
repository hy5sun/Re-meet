package com.comment.webcut;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

@SpringBootTest(properties = "spring.profiles.active=test")
@Import(com.comment.webcut.config.TestSocketIOConfig.class)
class WebcutApplicationTests {

	@org.springframework.boot.test.mock.mockito.MockBean
	private org.springframework.data.redis.core.RedisTemplate<String, Object> redisTemplate;

	@Test
	void contextLoads() {}
}
