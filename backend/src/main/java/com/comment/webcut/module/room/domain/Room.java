package com.comment.webcut.module.room.domain;

import com.comment.webcut.common.domain.BaseCreatedTimeEntity;
import com.comment.webcut.module.room.domain.value.RoomStatus;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.util.UUID;

@Entity
@Table(name = "rooms")
@Getter
@Builder
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Room extends BaseCreatedTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @JdbcTypeCode(SqlTypes.BINARY)
    @Column(columnDefinition = "BINARY(16)")
    private UUID id;

    @Column(nullable = false, columnDefinition = "BINARY(16)")
    private UUID hostId;

    @Column(nullable = false, columnDefinition = "BINARY(16)")
    private UUID backgroundPreviewId;

    @Column(nullable = false, columnDefinition = "BINARY(16)")
    private UUID avatarVideoId;

    @Column(nullable = false, unique = true)
    private String roomCode;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private RoomStatus status;

    @Column(nullable = false)
    private Integer totalCuts;
}
