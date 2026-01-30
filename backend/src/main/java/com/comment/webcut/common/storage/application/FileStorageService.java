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
}
