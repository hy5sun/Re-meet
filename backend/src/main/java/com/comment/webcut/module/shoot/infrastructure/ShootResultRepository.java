package com.comment.webcut.module.shoot.infrastructure;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import com.comment.webcut.module.shoot.domain.ShootResult;

public interface ShootResultRepository {

	ShootResult save(ShootResult shootResult);

	Optional<ShootResult> findByRoomIdAndMemberId(UUID roomId, UUID memberId);

	List<ShootResult> findAllByRoomId(UUID roomId);

	List<ShootResult> findAllByRoomIdIn(List<UUID> roomIds);

	List<ShootResult> findAllByMemberId(UUID memberId);

	List<ShootResult> findAllByMemberIdOrderByCreatedAtDesc(UUID memberId);
}
