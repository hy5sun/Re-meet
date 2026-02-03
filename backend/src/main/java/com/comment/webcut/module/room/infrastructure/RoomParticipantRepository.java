package com.comment.webcut.module.room.infrastructure;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import com.comment.webcut.module.room.domain.RoomParticipant;

public interface RoomParticipantRepository {

	RoomParticipant save(RoomParticipant participant);

	List<RoomParticipant> findByRoomId(UUID roomId);

	Optional<RoomParticipant> findByRoomIdAndMemberId(UUID roomId, UUID memberId);

	List<RoomParticipant> findAllByMemberId(UUID memberId);

	long countByRoomId(UUID roomId);

	void deleteByRoomIdAndMemberId(UUID roomId, UUID memberId);
}
