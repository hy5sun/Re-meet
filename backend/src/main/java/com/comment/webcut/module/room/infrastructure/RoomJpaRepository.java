package com.comment.webcut.module.room.infrastructure;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.comment.webcut.module.room.domain.Room;

public interface RoomJpaRepository extends JpaRepository<Room, UUID> {
	Optional<Room> findByRoomCode(String roomCode);
}
