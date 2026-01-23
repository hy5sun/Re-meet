package com.comment.webcut.module.avatar.domain;

import com.comment.webcut.common.domain.BaseCreatedTimeEntity;
import com.comment.webcut.module.avatar.domain.value.ExpressionVariabilityLevel;
import com.comment.webcut.module.avatar.domain.value.MovementSpeedLevel;
import com.comment.webcut.module.avatar.domain.value.SpeechSpeedLevel;
import com.comment.webcut.module.avatar.domain.value.VoiceTone;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.util.UUID;

@Entity
@Table(name = "avatars")
@Getter
@Builder
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Avatar extends BaseCreatedTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @JdbcTypeCode(SqlTypes.BINARY)
    @Column(columnDefinition = "BINARY(16)")
    private UUID id;

    @Column(nullable = false, columnDefinition = "BINARY(16)")
    private UUID memberId;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String originalImageUrl;

    @Column(nullable = false)
    private String description;

    /**
     * 페르소나 관련 정보
     */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ExpressionVariabilityLevel expressionVariabilityLevel;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private MovementSpeedLevel movementSpeedLevel;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String smileTraits;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private VoiceTone voiceTone;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private SpeechSpeedLevel speechSpeedLevel;

    @Column(columnDefinition = "TEXT")
    private String catchphrases;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String desiredPhrases;

    @Column(columnDefinition = "TEXT")
    private String aiRequests;
}
