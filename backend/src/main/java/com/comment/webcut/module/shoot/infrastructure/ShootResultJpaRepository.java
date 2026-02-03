package com.comment.webcut.module.shoot.infrastructure;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.comment.webcut.module.shoot.domain.ShootResult;

public interface ShootResultJpaRepository extends JpaRepository<ShootResult, UUID> {

	Optional<ShootResult> findByRoomId(UUID roomId);

	List<ShootResult> findAllByRoomIdIn(List<UUID> roomIds);
}
