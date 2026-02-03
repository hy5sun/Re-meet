package com.comment.webcut.module.shoot.infrastructure;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.comment.webcut.module.shoot.domain.CaptureCut;

public interface CaptureCutJpaRepository extends JpaRepository<CaptureCut, UUID> {

	@Query("SELECT c FROM CaptureCut c WHERE c.roomId = :roomId ORDER BY c.cutIndex DESC LIMIT 1")
	Optional<CaptureCut> findLatestByRoomId(@Param("roomId")
	UUID roomId);

	@Query("SELECT COALESCE(MAX(c.cutIndex), 0) FROM CaptureCut c WHERE c.roomId = :roomId")
	Integer findMaxCutIndexByRoomId(@Param("roomId")
	UUID roomId);
}
