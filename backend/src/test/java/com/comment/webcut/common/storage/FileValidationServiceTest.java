// package com.comment.webcut.common.storage;
//
// import static org.assertj.core.api.Assertions.assertThatThrownBy;
//
// import org.junit.jupiter.api.BeforeEach;
// import org.junit.jupiter.api.Test;
// import org.junit.jupiter.api.extension.ExtendWith;
// import org.mockito.junit.jupiter.MockitoExtension;
// import org.springframework.mock.web.MockMultipartFile;
//
// import com.comment.webcut.common.exception.BusinessException;
// import com.comment.webcut.common.storage.application.FileValidationService;
//
// @ExtendWith(MockitoExtension.class)
// class FileValidationServiceTest {
//
// 	private FileValidationService fileValidationService;
//
// 	@BeforeEach
// 	void setUp() {
// 		FileStorageProperties properties = new FileStorageProperties(
// 			"./uploads",
// 			20971520L,
// 			"http://localhost:8080",
// 			"test-bucket");
// 		fileValidationService = new FileValidationService(properties);
// 	}
//
// 	@Test
// 	void 이미지_JPEG_파일은_검증을_통과한다() {
// 		MockMultipartFile file = new MockMultipartFile(
// 			"file", "test.jpg", "image/jpeg", new byte[] {1, 2, 3});
// 		fileValidationService.validate(file);
// 	}
//
// 	@Test
// 	void 동영상_MP4_파일은_검증을_통과한다() {
// 		MockMultipartFile file = new MockMultipartFile(
// 			"file", "video.mp4", "video/mp4", new byte[] {1, 2, 3});
// 		fileValidationService.validate(file);
// 	}
//
// 	@Test
// 	void 음성_MP3_파일은_검증을_통과한다() {
// 		MockMultipartFile file = new MockMultipartFile(
// 			"file", "voice.mp3", "audio/mpeg", new byte[] {1, 2, 3});
// 		fileValidationService.validate(file);
// 	}
//
// 	@Test
// 	void 음성_WAV_파일은_검증을_통과한다() {
// 		MockMultipartFile file = new MockMultipartFile(
// 			"file", "voice.wav", "audio/wav", new byte[] {1, 2, 3});
// 		fileValidationService.validate(file);
// 	}
//
// 	@Test
// 	void 음성_M4A_파일은_검증을_통과한다() {
// 		MockMultipartFile file = new MockMultipartFile(
// 			"file", "voice.m4a", "audio/mp4", new byte[] {1, 2, 3});
// 		fileValidationService.validate(file);
// 	}
//
// 	@Test
// 	void 빈_파일이면_FILE_EMPTY_예외가_발생한다() {
// 		MockMultipartFile file = new MockMultipartFile(
// 			"file", "empty.jpg", "image/jpeg", new byte[0]);
//
// 		assertThatThrownBy(() -> fileValidationService.validate(file))
// 			.isInstanceOf(BusinessException.class)
// 			.extracting(e -> ((BusinessException)e).getErrorCode())
// 			.isEqualTo(ErrorCode.FILE_EMPTY);
// 	}
//
// 	@Test
// 	void 허용되지_않은_ContentType이면_INVALID_FILE_TYPE_예외가_발생한다() {
// 		MockMultipartFile file = new MockMultipartFile(
// 			"file", "doc.pdf", "application/pdf", new byte[] {1, 2, 3});
//
// 		assertThatThrownBy(() -> fileValidationService.validate(file))
// 			.isInstanceOf(BusinessException.class)
// 			.extracting(e -> ((BusinessException)e).getErrorCode())
// 			.isEqualTo(ErrorCode.INVALID_FILE_TYPE);
// 	}
//
// 	@Test
// 	void ContentType이_허용되어도_확장자가_허용되지_않으면_INVALID_FILE_TYPE_예외가_발생한다() {
// 		MockMultipartFile file = new MockMultipartFile(
// 			"file", "script.exe", "image/jpeg", new byte[] {1, 2, 3});
//
// 		assertThatThrownBy(() -> fileValidationService.validate(file))
// 			.isInstanceOf(BusinessException.class)
// 			.extracting(e -> ((BusinessException)e).getErrorCode())
// 			.isEqualTo(ErrorCode.INVALID_FILE_TYPE);
// 	}
//
// 	@Test
// 	void 오디오_ContentType이_허용되어도_확장자가_허용되지_않으면_INVALID_FILE_TYPE_예외가_발생한다() {
// 		MockMultipartFile file = new MockMultipartFile(
// 			"file", "voice.exe", "audio/mpeg", new byte[] {1, 2, 3});
//
// 		assertThatThrownBy(() -> fileValidationService.validate(file))
// 			.isInstanceOf(BusinessException.class)
// 			.extracting(e -> ((BusinessException)e).getErrorCode())
// 			.isEqualTo(ErrorCode.INVALID_FILE_TYPE);
// 	}
//
// 	@Test
// 	void 파일_크기가_제한을_초과하면_FILE_SIZE_EXCEEDED_예외가_발생한다() {
// 		FileStorageProperties smallLimitProperties = new FileStorageProperties(
// 			"./uploads",
// 			10L,
// 			"http://localhost:8080",
// 			"test-bucket");
// 		FileValidationService smallLimitService = new FileValidationService(smallLimitProperties);
//
// 		MockMultipartFile file = new MockMultipartFile(
// 			"file", "large.jpg", "image/jpeg", new byte[11]);
//
// 		assertThatThrownBy(() -> smallLimitService.validate(file))
// 			.isInstanceOf(BusinessException.class)
// 			.extracting(e -> ((BusinessException)e).getErrorCode())
// 			.isEqualTo(ErrorCode.FILE_SIZE_EXCEEDED);
// 	}
//
// 	@Test
// 	void ContentType이_null이면_INVALID_FILE_TYPE_예외가_발생한다() {
// 		MockMultipartFile file = new MockMultipartFile(
// 			"file", "test.jpg", null, new byte[] {1, 2, 3});
//
// 		assertThatThrownBy(() -> fileValidationService.validate(file))
// 			.isInstanceOf(BusinessException.class)
// 			.extracting(e -> ((BusinessException)e).getErrorCode())
// 			.isEqualTo(ErrorCode.INVALID_FILE_TYPE);
// 	}
// }
