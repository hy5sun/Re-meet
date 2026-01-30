package com.comment.webcut.common.storage;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.core.io.Resource;
import org.springframework.mock.web.MockMultipartFile;

import com.comment.webcut.common.exception.BusinessException;
import com.comment.webcut.common.exception.value.ErrorCode;
import com.comment.webcut.common.storage.application.LocalFileStorageService;

class LocalFileStorageServiceTest {

	@TempDir
	Path tempDir;

	private LocalFileStorageService storageService;

	@BeforeEach
	void setUp() {
		FileStorageProperties properties = new FileStorageProperties(
			tempDir.toString(), 20971520L, "http://localhost:8080/api/v1/files", "test-bucket");
		storageService = new LocalFileStorageService(properties);
	}

	@Nested
	class 파일_저장 {

		@Test
		void 파일을_저장하면_상대_경로를_반환한다() {
			// given
			MockMultipartFile file = new MockMultipartFile(
				"file", "photo.jpg", "image/jpeg", new byte[] {1, 2, 3});

			// when
			String relativePath = storageService.store(file, "backgrounds");

			// then
			assertThat(relativePath).startsWith("backgrounds/");
			assertThat(relativePath).endsWith(".jpg");
		}

		@Test
		void 저장된_파일이_디스크에_존재한다() {
			// given
			MockMultipartFile file = new MockMultipartFile(
				"file", "photo.png", "image/png", new byte[] {10, 20, 30});

			// when
			String relativePath = storageService.store(file, "backgrounds");

			// then
			Path storedFile = tempDir.resolve(relativePath);
			assertThat(storedFile).exists();
			assertThat(storedFile).isRegularFile();
		}

		@Test
		void 저장된_파일_내용이_원본과_일치한다() throws IOException {
			// given
			byte[] content = {1, 2, 3, 4, 5};
			MockMultipartFile file = new MockMultipartFile(
				"file", "photo.jpg", "image/jpeg", content);

			// when
			String relativePath = storageService.store(file, "backgrounds");

			// then
			byte[] stored = Files.readAllBytes(tempDir.resolve(relativePath));
			assertThat(stored).isEqualTo(content);
		}

		@Test
		void 저장_시_파일명은_UUID로_변환된다() {
			// given
			MockMultipartFile file = new MockMultipartFile(
				"file", "original-name.jpg", "image/jpeg", new byte[] {1});

			// when
			String relativePath = storageService.store(file, "backgrounds");

			// then
			String filename = relativePath.substring(relativePath.lastIndexOf('/') + 1);
			assertThat(filename).doesNotContain("original-name");
			assertThat(filename).matches("[a-f0-9\\-]+\\.jpg");
		}

		@Test
		void 하위_디렉토리가_자동_생성된다() {
			// given
			MockMultipartFile file = new MockMultipartFile(
				"file", "test.png", "image/png", new byte[] {1});

			// when
			storageService.store(file, "new-directory");

			// then
			assertThat(tempDir.resolve("new-directory")).isDirectory();
		}

		@Test
		void 확장자가_없으면_png로_기본_설정된다() {
			// given
			MockMultipartFile file = new MockMultipartFile(
				"file", "noext", "image/png", new byte[] {1});

			// when
			String relativePath = storageService.store(file, "backgrounds");

			// then
			assertThat(relativePath).endsWith(".png");
		}

		@Test
		void 디렉토리가_비어있으면_루트에_저장된다() {
			// given
			MockMultipartFile file = new MockMultipartFile(
				"file", "root.jpg", "image/jpeg", new byte[] {1, 2, 3});

			// when
			String relativePath = storageService.store(file, "");

			// then
			assertThat(relativePath).doesNotContain("/");
			assertThat(tempDir.resolve(relativePath)).exists();
		}

		@Test
		void 샘플_이미지_파일도_저장할_수_있다() throws IOException {
			// given
			InputStream imageStream = getClass().getClassLoader().getResourceAsStream("test-image.jpg");
			assertThat(imageStream).isNotNull();

			MockMultipartFile file = new MockMultipartFile(
				"file", "sample.jpg", "image/jpeg", imageStream);

			// when
			String relativePath = storageService.store(file, "backgrounds");

			// then
			Path storedFile = tempDir.resolve(relativePath);
			assertThat(storedFile).exists();
			assertThat(Files.size(storedFile)).isGreaterThan(0);
		}
	}

	@Nested
	class 파일_삭제 {

		@Test
		void 저장된_파일을_삭제할_수_있다() {
			// given
			MockMultipartFile file = new MockMultipartFile(
				"file", "delete-me.jpg", "image/jpeg", new byte[] {1, 2, 3});
			String relativePath = storageService.store(file, "backgrounds");

			// when
			storageService.delete(relativePath);

			// then
			assertThat(tempDir.resolve(relativePath)).doesNotExist();
		}

		@Test
		void 존재하지_않는_파일_삭제는_예외_없이_진행된다() {
			// when & then
			storageService.delete("backgrounds/nonexistent.jpg");
		}
	}

	@Nested
	class 파일_로드 {

		@Test
		void 저장된_파일을_Resource로_로드할_수_있다() {
			// given
			MockMultipartFile file = new MockMultipartFile(
				"file", "load-me.jpg", "image/jpeg", new byte[] {1, 2, 3});
			String relativePath = storageService.store(file, "backgrounds");

			// when
			Resource resource = storageService.loadAsResource(relativePath);

			// then
			assertThat(resource.exists()).isTrue();
			assertThat(resource.isReadable()).isTrue();
		}

		@Test
		void 존재하지_않는_파일을_로드하면_FILE_NOT_FOUND_예외가_발생한다() {
			// when & then
			assertThatThrownBy(() -> storageService.loadAsResource("backgrounds/nonexistent.jpg"))
				.isInstanceOf(BusinessException.class)
				.extracting(e -> ((BusinessException)e).getErrorCode())
				.isEqualTo(ErrorCode.FILE_NOT_FOUND);
		}

		@Test
		void 샘플_이미지_파일을_저장하고_로드할_수_있다() throws IOException {
			// given
			InputStream imageStream = getClass().getClassLoader().getResourceAsStream("test-image.jpg");
			MockMultipartFile file = new MockMultipartFile(
				"file", "sample.jpg", "image/jpeg", imageStream);

			// when
			String relativePath = storageService.store(file, "backgrounds");
			Resource resource = storageService.loadAsResource(relativePath);

			// then
			assertThat(resource.exists()).isTrue();
			assertThat(resource.contentLength()).isGreaterThan(0);
		}
	}
}
