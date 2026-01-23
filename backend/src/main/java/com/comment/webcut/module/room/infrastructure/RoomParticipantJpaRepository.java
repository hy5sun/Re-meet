package com.comment.webcut.module.room.infrastructure;

import com.comment.webcut.module.room.domain.RoomParticipant;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface RoomParticipantJpaRepository extends JpaRepository<RoomParticipant, UUID> {
}
