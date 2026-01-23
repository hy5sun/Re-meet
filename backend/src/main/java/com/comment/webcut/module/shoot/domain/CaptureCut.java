package com.comment.webcut.module.shoot.domain;

import com.comment.webcut.common.domain.BaseCreatedTimeEntity;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.util.UUID;

@Entity
@Table(name = "capture_cuts")
@Getter
@Builder
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class CaptureCut extends BaseCreatedTimeEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @JdbcTypeCode(SqlTypes.BINARY)
    @Column(columnDefinition = "BINARY(16)")
    private UUID id;

    @Column(nullable = false, columnDefinition = "BINARY(16)")
    private UUID roomId;

    @Column(nullable = false, columnDefinition = "BINARY(16)")
    private UUID backgroundPreviewId;

    @Column(nullable = false)
    private Integer cutIndex;

    @Column(columnDefinition = "TEXT")
    private String cutImageUrl;
}
