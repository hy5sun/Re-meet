package com.comment.webcut.module.shoot.infrastructure;

import java.util.Optional;
import java.util.UUID;

import com.comment.webcut.module.shoot.domain.CaptureCut;

public interface CaptureCutRepository {

	CaptureCut save(CaptureCut captureCut);

	Optional<CaptureCut> findLatestByRoomId(UUID roomId);

	Integer findMaxCutIndexByRoomId(UUID roomId);
}
