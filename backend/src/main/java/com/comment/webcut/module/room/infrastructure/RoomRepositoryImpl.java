package com.comment.webcut.module.room.infrastructure;

import java.util.Optional;
import java.util.UUID;

import org.springframework.stereotype.Repository;

import com.comment.webcut.module.room.domain.Room;

import lombok.RequiredArgsConstructor;

@Repository
@RequiredArgsConstructor
public class RoomRepositoryImpl implements RoomRepository {

	private final RoomJpaRepository jpaRepository;

	@Override
	public Room save(Room room) {
		return jpaRepository.save(room);
	}

	@Override
	public Optional<Room> findById(UUID id) {
		return jpaRepository.findById(id);
	}

	@Override
	public Optional<Room> findByRoomCode(String roomCode) {
		return jpaRepository.findByRoomCode(roomCode);
	}
}
