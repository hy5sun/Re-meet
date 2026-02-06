package com.comment.webcut.module.room.dto.request;

import java.util.UUID;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/**
 * 방 생성 요청 DTO
 *
 * [변경] videoId 필드 추가 (nullable)
 * - 기존에는 방 생성 시 무조건 새 AI 영상을 생성했음
 * - 이제 프론트에서 모달을 통해 이미 만들어진 영상을 선택할 수 있음
 * - videoId가 null이면 → 기존처럼 새 영상 생성 (하위 호환 보장)
 * - videoId가 있으면 → 해당 영상을 재사용 (새로 생성하지 않음)
 * - UUID는 참조 타입이므로 JSON에 videoId 필드가 없으면 자동으로 null
 * - @NotNull 어노테이션이 없으므로 validation도 통과
 */
public record CreateRoomRequest(
	UUID avatarId,
	UUID videoId,
	UUID backgroundPreviewId,
	@NotNull(message = "촬영 컷 수는 필수입니다.") @Min(value = 1, message = "촬영 컷 수는 최소 1 이상이어야 합니다.") @Max(value = 4, message = "촬영 컷 수는 최대 4까지 가능합니다.")
	Integer totalCuts) {
}
