package com.comment.webcut;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

import com.comment.webcut.config.TestSocketIOConfig;

@SpringBootTest
@Import(TestSocketIOConfig.class)
class WebcutApplicationTests {

	@Test
	void contextLoads() {}
}
