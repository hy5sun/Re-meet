package com.comment.webcut.module.room.infrastructure;

import java.util.Optional;
import java.util.UUID;

import com.comment.webcut.module.room.domain.Room;

public interface RoomRepository {

	Room save(Room room);

	Optional<Room> findById(UUID id);

	Optional<Room> findByRoomCode(String roomCode);
}
