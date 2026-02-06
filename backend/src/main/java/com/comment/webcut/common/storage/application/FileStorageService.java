package com.comment.webcut.common.storage.application;

import org.springframework.core.io.Resource;
import org.springframework.web.multipart.MultipartFile;

public interface FileStorageService {

	/**
	 * 파일을 저장하고, 저장된 "파일 키"(상대 경로)를 반환합니다.
	 *
	 * <p>
	 * 예: {@code backgrounds/uuid.png}
	 * </p>
	 *
	 * @param file 저장할 파일
	 * @param directory 하위 디렉토리 (예: "backgrounds")
	 * @return 저장된 파일 키(상대 경로)
	 */
	String store(MultipartFile file, String directory);

	/**
	 * 저장된 파일 키(상대 경로)에 해당하는 파일을 삭제합니다.
	 * @param relativePath 저장된 파일 키(상대 경로)
	 */
	void delete(String relativePath);

	/**
	 * 저장된 파일 키(상대 경로)에 해당하는 Resource를 반환합니다.
	 * @param relativePath 저장된 파일 키(상대 경로)
	 * @return Resource
	 */
	Resource loadAsResource(String relativePath);

	/**
	 * 저장된 파일 키(상대 경로)를 전체 URL로 변환합니다.
	 * <p>
	 * 예: {@code avatars/images/uuid.png} -> {@code http://localhost:8080/api/v1/files/avatars/images/uuid.png}
	 * </p>
	 *
	 * @param relativePath 저장된 파일 키(상대 경로)
	 * @return 전체 URL (null 또는 빈 문자열인 경우 null 반환)
	 */
	String getFullUrl(String relativePath);

	/**
	 * byte 배열을 직접 저장하고, 저장된 "파일 키"(상대 경로)를 반환합니다.
	 *
	 * @param bytes 저장할 바이트 배열
	 * @param directory 하위 디렉토리 (예: "avatars/voices")
	 * @param filename 파일명 (예: "uuid.mp3")
	 * @param contentType 콘텐츠 타입 (예: "audio/mpeg")
	 * @return 저장된 파일 키(상대 경로)
	 */
	String store(byte[] bytes, String directory, String filename, String contentType);
}
