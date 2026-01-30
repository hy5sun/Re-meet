package com.comment.webcut.common.storage;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.comment.webcut.common.exception.BusinessException;
import com.comment.webcut.common.exception.value.ErrorCode;
import com.comment.webcut.common.storage.application.FileStorageService;
import com.comment.webcut.common.storage.application.FileValidationService;
import com.comment.webcut.common.storage.presentation.FileController;

@WebMvcTest(controllers = FileController.class)
@ActiveProfiles("dev")
@AutoConfigureMockMvc(addFilters = false)
class FileControllerTest {

	@Autowired
	private MockMvc mockMvc;

	@MockitoBean
	private FileStorageService fileStorageService;

	@MockitoBean
	private FileValidationService fileValidationService;

	@Nested
	class 파일_서빙 {

		@Test
		void 존재하는_파일을_요청하면_200과_inline_헤더를_반환한다() throws Exception {
			// given
			byte[] content = {1, 2, 3, 4, 5};
			Resource resource = new ByteArrayResource(content);
			given(fileStorageService.loadAsResource("backgrounds/test.jpg")).willReturn(resource);

			// when & then
			mockMvc.perform(get("/api/v1/files/backgrounds/test.jpg"))
				.andExpect(status().isOk())
				.andExpect(header().string("Content-Disposition", "inline"));
		}

		@Test
		void 존재하지_않는_파일을_요청하면_404를_반환한다() throws Exception {
			// given
			given(fileStorageService.loadAsResource(anyString()))
				.willThrow(new BusinessException(ErrorCode.FILE_NOT_FOUND));

			// when & then
			mockMvc.perform(get("/api/v1/files/backgrounds/nonexistent.jpg"))
				.andExpect(status().isNotFound());
		}

		@Test
		void 중첩_경로_파일도_서빙할_수_있다() throws Exception {
			// given
			byte[] content = {10, 20, 30};
			Resource resource = new ByteArrayResource(content);
			given(fileStorageService.loadAsResource("backgrounds/sub/test.png")).willReturn(resource);

			// when & then
			mockMvc.perform(get("/api/v1/files/backgrounds/sub/test.png"))
				.andExpect(status().isOk());
		}
	}
}
