package com.comment.webcut.module.room.infrastructure;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.comment.webcut.module.room.domain.RoomParticipant;

public interface RoomParticipantJpaRepository extends JpaRepository<RoomParticipant, UUID> {}
