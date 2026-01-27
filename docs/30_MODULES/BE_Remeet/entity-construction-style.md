# Remeet Server - 엔티티 생성 스타일 가이드 (Public Builder)

## 개요
Remeet는 **외부에서 builder()를 직접 호출**하는 엔티티 생성 방식을 사용합니다.
정적 팩토리 메서드(`of`, `from`)는 사용하지 않습니다.

---

## 기본 규칙
- `@Builder`는 **클래스 레벨**에 선언합니다.
- `@AllArgsConstructor(access = PRIVATE)` + `@NoArgsConstructor(access = PROTECTED)` 조합을 사용합니다.
- 외부에서 `Entity.builder()`로 객체를 생성합니다.
- 기본값이 필요한 경우 `@Builder.Default` 또는 필드 기본값으로 처리합니다.

---

## 예시

```java
package com.comment.webcut.module.avatar.domain;

import com.comment.webcut.common.domain.BaseCreatedTimeEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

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
}
```

### 생성 예시
```java
Avatar avatar = Avatar.builder()
    .memberId(memberId)
    .name("Default")
    .build();
```

---

## 주의사항
- `of`, `from` 같은 정적 팩토리 메서드는 사용하지 않습니다.
- 엔티티 생성 로직은 서비스/도메인 정책에 따라 builder 호출부에서 명시합니다.
