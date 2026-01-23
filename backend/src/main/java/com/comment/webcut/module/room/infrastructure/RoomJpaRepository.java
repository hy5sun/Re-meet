package com.comment.webcut.module.room.infrastructure;

import com.comment.webcut.module.room.domain.Room;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RoomJpaRepository extends JpaRepository<Room, UUID> {}
