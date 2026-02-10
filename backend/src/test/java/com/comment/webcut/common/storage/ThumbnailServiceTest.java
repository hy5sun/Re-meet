package com.comment.webcut.common.storage;

import static org.assertj.core.api.Assertions.assertThat;

import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import javax.imageio.ImageIO;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

import com.comment.webcut.common.storage.application.ThumbnailService;

class ThumbnailServiceTest {

	private ThumbnailService thumbnailService;

	@BeforeEach
	void setUp() {
		thumbnailService = new ThumbnailService();
	}

	@Nested
	class 썸네일_생성 {

		@Test
		void JPEG_이미지에서_썸네일을_생성한다() throws IOException {
			// given
			InputStream imageStream = getClass().getClassLoader().getResourceAsStream("test-image.jpg");
			assertThat(imageStream).isNotNull();
			MockMultipartFile file = new MockMultipartFile(
				"file", "photo.jpg", "image/jpeg", imageStream);

			// when
			byte[] thumbnail = thumbnailService.generateThumbnail(file, 400, 0.8f);

			// then
			assertThat(thumbnail).isNotNull();
			assertThat(thumbnail.length).isGreaterThan(0);

			BufferedImage thumbImage = ImageIO.read(new ByteArrayInputStream(thumbnail));
			assertThat(thumbImage).isNotNull();
			assertThat(thumbImage.getWidth()).isLessThanOrEqualTo(400);
		}

		@Test
		void 원본보다_작은_maxWidth에도_비율이_유지된다() throws IOException {
			// given
			InputStream imageStream = getClass().getClassLoader().getResourceAsStream("test-image.jpg");
			MockMultipartFile file = new MockMultipartFile(
				"file", "photo.jpg", "image/jpeg", imageStream);

			BufferedImage original = ImageIO.read(
				getClass().getClassLoader().getResourceAsStream("test-image.jpg"));
			double originalAspectRatio = (double)original.getWidth() / original.getHeight();

			// when
			byte[] thumbnail = thumbnailService.generateThumbnail(file, 200, 0.8f);

			// then
			BufferedImage thumbImage = ImageIO.read(new ByteArrayInputStream(thumbnail));
			double thumbAspectRatio = (double)thumbImage.getWidth() / thumbImage.getHeight();
			assertThat(thumbAspectRatio).isCloseTo(originalAspectRatio, org.assertj.core.api.Assertions.within(0.05));
		}

		@Test
		void 생성된_썸네일은_JPEG_포맷이다() throws IOException {
			// given
			InputStream imageStream = getClass().getClassLoader().getResourceAsStream("test-image.jpg");
			MockMultipartFile file = new MockMultipartFile(
				"file", "photo.jpg", "image/jpeg", imageStream);

			// when
			byte[] thumbnail = thumbnailService.generateThumbnail(file, 400, 0.8f);

			// then
			// JPEG files start with FF D8
			assertThat(thumbnail[0] & 0xFF).isEqualTo(0xFF);
			assertThat(thumbnail[1] & 0xFF).isEqualTo(0xD8);
		}

		@Test
		void 생성된_썸네일은_progressive_JPEG이다() throws IOException {
			// given
			InputStream imageStream = getClass().getClassLoader().getResourceAsStream("test-image.jpg");
			MockMultipartFile file = new MockMultipartFile(
				"file", "photo.jpg", "image/jpeg", imageStream);

			// when
			byte[] thumbnail = thumbnailService.generateThumbnail(file, 400, 0.8f);

			// then - SOF2 marker (FF C2) indicates progressive JPEG
			assertThat(containsMarker(thumbnail, 0xFF, 0xC2))
				.as("썸네일은 progressive JPEG (SOF2 마커 FF C2 포함)")
				.isTrue();
		}

		@Test
		void PNG_이미지에서도_JPEG_썸네일을_생성한다() throws IOException {
			// given - create a simple PNG in memory
			BufferedImage pngImage = new BufferedImage(800, 600, BufferedImage.TYPE_INT_ARGB);
			java.io.ByteArrayOutputStream baos = new java.io.ByteArrayOutputStream();
			ImageIO.write(pngImage, "png", baos);

			MockMultipartFile file = new MockMultipartFile(
				"file", "photo.png", "image/png", baos.toByteArray());

			// when
			byte[] thumbnail = thumbnailService.generateThumbnail(file, 400, 0.8f);

			// then
			assertThat(thumbnail).isNotNull();
			assertThat(thumbnail[0] & 0xFF).isEqualTo(0xFF);
			assertThat(thumbnail[1] & 0xFF).isEqualTo(0xD8);

			BufferedImage thumbImage = ImageIO.read(new ByteArrayInputStream(thumbnail));
			assertThat(thumbImage.getWidth()).isEqualTo(400);
		}

		@Test
		void 원본이_maxWidth보다_작으면_크기를_유지하고_재인코딩한다() throws IOException {
			// given - create small 100x100 image
			BufferedImage smallImage = new BufferedImage(100, 100, BufferedImage.TYPE_INT_RGB);
			java.io.ByteArrayOutputStream baos = new java.io.ByteArrayOutputStream();
			ImageIO.write(smallImage, "png", baos);

			MockMultipartFile file = new MockMultipartFile(
				"file", "small.png", "image/png", baos.toByteArray());

			// when
			byte[] thumbnail = thumbnailService.generateThumbnail(file, 400, 0.8f);

			// then
			BufferedImage thumbImage = ImageIO.read(new ByteArrayInputStream(thumbnail));
			assertThat(thumbImage.getWidth()).isEqualTo(100);
			assertThat(thumbImage.getHeight()).isEqualTo(100);
		}

		@Test
		void 디코딩할_수_없는_데이터는_null을_반환한다() throws IOException {
			// given
			MockMultipartFile file = new MockMultipartFile(
				"file", "not-image.txt", "text/plain", "hello".getBytes());

			// when
			byte[] thumbnail = thumbnailService.generateThumbnail(file, 400, 0.8f);

			// then
			assertThat(thumbnail).isNull();
		}
	}

	private boolean containsMarker(byte[] data, int marker1, int marker2) {
		for (int i = 0; i < data.length - 1; i++) {
			if ((data[i] & 0xFF) == marker1 && (data[i + 1] & 0xFF) == marker2) {
				return true;
			}
		}
		return false;
	}
}
