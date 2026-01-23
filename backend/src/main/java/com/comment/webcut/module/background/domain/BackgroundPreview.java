package com.comment.webcut.module.background.domain;

import com.comment.webcut.common.domain.BaseCreatedTimeEntity;
import com.comment.webcut.module.background.domain.value.BackgroundType;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.util.UUID;

@Entity
@Table(name = "background_previews")
@Getter
@Builder
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class BackgroundPreview extends BaseCreatedTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @JdbcTypeCode(SqlTypes.BINARY)
    @Column(columnDefinition = "BINARY(16)")
    private UUID id;

    @Column(nullable = false, columnDefinition = "BINARY(16)")
    private UUID roomId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private BackgroundType backgroundType;

    @Column(columnDefinition = "TEXT")
    private String previewUrl;
}
