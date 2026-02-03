package com.comment.webcut.common.util;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;

import org.springframework.web.multipart.MultipartFile;

public class FileUtils {

	private FileUtils() {
		throw new IllegalStateException("Utility class");
	}

	/**
	 * byte 배열을 MultipartFile로 변환합니다.
	 *
	 * @param bytes 변환할 byte 배열
	 * @param filename 파일 이름
	 * @param contentType MIME 타입
	 * @return MultipartFile 객체
	 */
	public static MultipartFile bytesToMultipartFile(byte[] bytes, String filename, String contentType) {
		return new ByteArrayMultipartFile(bytes, filename, contentType);
	}

	/**
	 * byte 배열 기반 MultipartFile 구현체
	 */
	private static class ByteArrayMultipartFile implements MultipartFile {
		private final byte[] bytes;
		private final String filename;
		private final String contentType;

		public ByteArrayMultipartFile(byte[] bytes, String filename, String contentType) {
			this.bytes = bytes;
			this.filename = filename;
			this.contentType = contentType;
		}

		@Override
		public String getName() {
			return "file";
		}

		@Override
		public String getOriginalFilename() {
			return filename;
		}

		@Override
		public String getContentType() {
			return contentType;
		}

		@Override
		public boolean isEmpty() {
			return bytes == null || bytes.length == 0;
		}

		@Override
		public long getSize() {
			return bytes.length;
		}

		@Override
		public byte[] getBytes() {
			return bytes;
		}

		@Override
		public InputStream getInputStream() {
			return new ByteArrayInputStream(bytes);
		}

		@Override
		public void transferTo(File dest) throws IOException, IllegalStateException {
			throw new UnsupportedOperationException("transferTo is not supported");
		}
	}

	/**
	 * 파일 확장자를 추출합니다.
	 *
	 * @param filename 파일 이름
	 * @return 확장자 (점 포함, 예: ".png"), 없으면 빈 문자열
	 */
	public static String getFileExtension(String filename) {
		if (filename == null || filename.isEmpty()) {
			return "";
		}
		int lastDotIndex = filename.lastIndexOf('.');
		return (lastDotIndex == -1) ? "" : filename.substring(lastDotIndex);
	}

	/**
	 * MIME 타입에서 파일 확장자를 추론합니다.
	 *
	 * @param mimeType MIME 타입 (예: "image/png")
	 * @return 파일 확장자 (점 포함, 예: ".png")
	 */
	public static String inferExtensionFromMimeType(String mimeType) {
		if (mimeType == null || mimeType.isEmpty()) {
			return ".bin";
		}

		return switch (mimeType.toLowerCase()) {
			case "image/png" -> ".png";
			case "image/jpeg", "image/jpg" -> ".jpg";
			case "image/webp" -> ".webp";
			case "image/gif" -> ".gif";
			default -> {
				int slashIndex = mimeType.indexOf('/');
				if (slashIndex != -1 && slashIndex < mimeType.length() - 1) {
					yield "." + mimeType.substring(slashIndex + 1);
				}
				yield ".bin";
			}
		};
	}
}
