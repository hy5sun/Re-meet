package com.comment.webcut.module.room.infrastructure;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.stereotype.Repository;

import com.comment.webcut.module.room.domain.RoomParticipant;

import lombok.RequiredArgsConstructor;

@Repository
@RequiredArgsConstructor
public class RoomParticipantRepositoryImpl implements RoomParticipantRepository {

	private final RoomParticipantJpaRepository jpaRepository;

	@Override
	public RoomParticipant save(RoomParticipant participant) {
		return jpaRepository.save(participant);
	}

	@Override
	public List<RoomParticipant> findByRoomId(UUID roomId) {
		return jpaRepository.findByRoomId(roomId);
	}

	@Override
	public Optional<RoomParticipant> findByRoomIdAndMemberId(UUID roomId, UUID memberId) {
		return jpaRepository.findByRoomIdAndMemberId(roomId, memberId);
	}

	@Override
	public List<RoomParticipant> findAllByMemberId(UUID memberId) {
		return jpaRepository.findAllByMemberId(memberId);
	}

	@Override
	public long countByRoomId(UUID roomId) {
		return jpaRepository.countByRoomId(roomId);
	}

	@Override
	public void deleteByRoomIdAndMemberId(UUID roomId, UUID memberId) {
		jpaRepository.deleteByRoomIdAndMemberId(roomId, memberId);
	}
}
