package com.comment.webcut.module.room.infrastructure;

import com.comment.webcut.module.room.domain.Room;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface RoomJpaRepository extends JpaRepository<Room, UUID> {
}
