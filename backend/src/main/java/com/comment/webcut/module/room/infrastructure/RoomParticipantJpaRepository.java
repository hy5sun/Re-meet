package com.comment.webcut.module.room.infrastructure;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.comment.webcut.module.room.domain.RoomParticipant;

public interface RoomParticipantJpaRepository extends JpaRepository<RoomParticipant, UUID> {
	List<RoomParticipant> findByRoomId(UUID roomId);

	boolean existsByRoomIdAndMemberId(UUID roomId, UUID memberId);

	Optional<RoomParticipant> findByRoomIdAndMemberId(UUID roomId, UUID memberId);

	List<RoomParticipant> findAllByMemberId(UUID memberId);

	long countByRoomId(UUID roomId);

	void deleteByRoomIdAndMemberId(UUID roomId, UUID memberId);
}
