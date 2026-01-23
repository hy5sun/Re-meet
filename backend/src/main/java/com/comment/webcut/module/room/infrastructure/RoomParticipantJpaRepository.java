package com.comment.webcut.module.room.infrastructure;

import com.comment.webcut.module.room.domain.RoomParticipant;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RoomParticipantJpaRepository extends JpaRepository<RoomParticipant, UUID> {}
