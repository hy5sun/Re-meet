# Remeet QueryDSL 가이드

이 문서는 Remeet 프로젝트에서 QueryDSL을 사용하기 위한 설정 및 사용 패턴을 정의합니다.

---

## 목차
0. [사용 기준 (JPA vs QueryDSL)](#0-사용-기준-jpa-vs-querydsl)
1. [Gradle 설정](#1-gradle-설정)
2. [QueryDSL Config](#2-querydsl-config)
3. [CustomRepository 패턴](#3-customrepository-패턴)
4. [동적 쿼리 (Dynamic Query)](#4-동적-쿼리-dynamic-query)
5. [복잡한 조인 및 집계](#5-복잡한-조인-및-집계)
6. [DTO Projection](#6-dto-projection)
7. [페이징 처리](#7-페이징-처리)
8. [주의사항](#8-주의사항)

---

## 0. 사용 기준 (JPA vs QueryDSL)

| 상황 | 사용 기술 |
|---|---|
| 단순 CRUD (save, findById, delete) | Spring Data JPA |
| 메서드명으로 해결 (findByEmail, existsByNickname) | Spring Data JPA |
| 동적 조건 (null 체크 필요) | QueryDSL |
| 복잡한 조인 (3개 이상 테이블) | QueryDSL |
| DTO 프로젝션 (엔티티 전체가 아닌 일부 필드) | QueryDSL |
| 집계/통계 (GROUP BY, HAVING) | QueryDSL |
| 서브쿼리 | QueryDSL |

---

## 1. Gradle 설정

> **중요**: Spring Boot 3.x는 Jakarta EE를 사용하므로 `jakarta` classifier가 필수입니다.

### build.gradle

```groovy
plugins {
    id 'java'
    id 'org.springframework.boot' version '3.5.9'
    id 'io.spring.dependency-management' version '1.1.7'
}

dependencies {
    // QueryDSL (Spring Boot 3.x + Jakarta)
    implementation 'com.querydsl:querydsl-jpa:5.1.0:jakarta'
    annotationProcessor 'com.querydsl:querydsl-apt:5.1.0:jakarta'
    annotationProcessor 'jakarta.annotation:jakarta.annotation-api'
    annotationProcessor 'jakarta.persistence:jakarta.persistence-api'
}

// QClass 생성 위치 설정
def querydslDir = "$buildDir/generated/querydsl"

sourceSets {
    main.java.srcDirs += [ querydslDir ]
}

tasks.withType(JavaCompile) {
    options.generatedSourceOutputDirectory.set(file(querydslDir))
}

clean {
    delete file(querydslDir)
}
```

### QClass 생성

```bash
./gradlew clean compileJava
```

생성 위치: `build/generated/querydsl/com/comment/webcut/module/{domain}/domain/Q{Entity}.java`

**규칙**: QClass는 **자동 생성**만 사용합니다. 수동 작성 및 Git 커밋 금지.

---

## 2. QueryDSL Config

### QueryDSLConfig.java

> ⏳ **구현 필요**: `common/config/` 하위에 생성

```java
package com.comment.webcut.common.config;

import com.querydsl.jpa.impl.JPAQueryFactory;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class QueryDSLConfig {

  @PersistenceContext
  private EntityManager entityManager;

  @Bean
  public JPAQueryFactory jpaQueryFactory() {
    return new JPAQueryFactory(entityManager);
  }
}
```

---

## 3. CustomRepository 패턴

QueryDSL을 사용한 복잡한 쿼리는 **CustomRepository 패턴**으로 구현합니다.

### 3.1. 구조

```text
module/member/infrastructure/
├── MemberRepository.java           # JpaRepository 확장
├── MemberRepositoryCustom.java     # QueryDSL 메서드 인터페이스
└── MemberRepositoryImpl.java       # QueryDSL 구현체
```

### 3.2. 인터페이스 정의

**MemberRepositoryCustom.java**

```java
package com.comment.webcut.module.member.infrastructure;

import com.comment.webcut.module.member.domain.Member;
import java.util.List;

public interface MemberRepositoryCustom {

  List<Member> searchByCondition(MemberSearchCondition condition);
}
```

### 3.3. 구현체

**MemberRepositoryImpl.java**

```java
package com.comment.webcut.module.member.infrastructure;

import static com.comment.webcut.module.member.domain.QMember.member;

import com.comment.webcut.module.member.domain.Member;
import com.querydsl.core.BooleanBuilder;
import com.querydsl.jpa.impl.JPAQueryFactory;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;

@Repository
@RequiredArgsConstructor
public class MemberRepositoryImpl implements MemberRepositoryCustom {

  private final JPAQueryFactory queryFactory;

  @Override
  public List<Member> searchByCondition(MemberSearchCondition condition) {
    return queryFactory
        .selectFrom(member)
        .where(buildPredicate(condition))
        .fetch();
  }

  private BooleanBuilder buildPredicate(MemberSearchCondition condition) {
    BooleanBuilder builder = new BooleanBuilder();

    if (condition.getNickname() != null) {
      builder.and(member.nickname.containsIgnoreCase(condition.getNickname()));
    }
    if (condition.getEmail() != null) {
      builder.and(member.email.eq(condition.getEmail()));
    }

    return builder;
  }
}
```

> **중요**: 클래스명은 반드시 `{Repository명}Impl`이어야 Spring Data JPA가 자동으로 연결합니다.

### 3.4. Repository 확장

**MemberRepository.java**

```java
package com.comment.webcut.module.member.infrastructure;

import com.comment.webcut.module.member.domain.Member;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MemberRepository extends JpaRepository<Member, UUID>, MemberRepositoryCustom {
  // JpaRepository 기본 메서드 + Custom 메서드 모두 사용 가능
}
```

---

## 4. 동적 쿼리 (Dynamic Query)

조건이 null일 때 자동으로 무시되는 동적 쿼리 패턴입니다.

### 4.1. BooleanBuilder 방식

```java
import com.querydsl.core.BooleanBuilder;

public List<Room> searchRooms(RoomSearchCondition condition) {
  BooleanBuilder builder = new BooleanBuilder();

  // null이 아닌 조건만 추가
  if (condition.getTitle() != null) {
    builder.and(room.title.containsIgnoreCase(condition.getTitle()));
  }
  if (condition.getStatus() != null) {
    builder.and(room.status.eq(condition.getStatus()));
  }
  if (condition.getHostId() != null) {
    builder.and(room.hostId.eq(condition.getHostId()));
  }

  return queryFactory
      .selectFrom(room)
      .where(builder)
      .fetch();
}
```

### 4.2. BooleanExpression 방식 (권장)

메서드 분리로 가독성을 높이는 방식입니다.

```java
import com.querydsl.core.types.dsl.BooleanExpression;

public List<Room> searchRooms(RoomSearchCondition condition) {
  return queryFactory
      .selectFrom(room)
      .where(
          titleContains(condition.getTitle()),
          statusEq(condition.getStatus()),
          hostIdEq(condition.getHostId())
      )
      .fetch();
}

// null 반환 시 조건에서 자동 제외
private BooleanExpression titleContains(String title) {
  return title != null ? room.title.containsIgnoreCase(title) : null;
}

private BooleanExpression statusEq(RoomStatus status) {
  return status != null ? room.status.eq(status) : null;
}

private BooleanExpression hostIdEq(UUID hostId) {
  return hostId != null ? room.hostId.eq(hostId) : null;
}
```

**장점**:
- 조건별 메서드 분리로 재사용 가능
- `where()`에 null 전달 시 자동으로 무시됨
- 테스트 용이

---

## 5. 복잡한 조인 및 집계

### 5.1. 기본 조인

```java
import static com.comment.webcut.module.room.domain.QRoom.room;
import static com.comment.webcut.module.room.domain.QRoomParticipant.roomParticipant;

public List<Room> findRoomsWithParticipants(UUID memberId) {
  return queryFactory
      .selectFrom(room)
      .join(room.participants, roomParticipant)
      .where(roomParticipant.memberId.eq(memberId))
      .fetch();
}
```

### 5.2. Fetch Join (N+1 방지)

```java
public List<Room> findRoomsWithParticipantsFetch(UUID memberId) {
  return queryFactory
      .selectFrom(room)
      .join(room.participants, roomParticipant).fetchJoin()
      .where(roomParticipant.memberId.eq(memberId))
      .distinct()
      .fetch();
}
```

### 5.3. Left Join

```java
public List<Room> findAllRoomsWithOptionalParticipants() {
  return queryFactory
      .selectFrom(room)
      .leftJoin(room.participants, roomParticipant).fetchJoin()
      .fetch();
}
```

### 5.4. 집계 함수

```java
import com.querydsl.core.Tuple;

public List<Tuple> countParticipantsByRoom() {
  return queryFactory
      .select(room.id, roomParticipant.count())
      .from(room)
      .leftJoin(room.participants, roomParticipant)
      .groupBy(room.id)
      .fetch();
}

// 결과 사용
for (Tuple tuple : result) {
  UUID roomId = tuple.get(room.id);
  Long count = tuple.get(roomParticipant.count());
}
```

### 5.5. Having 절

```java
public List<Tuple> findRoomsWithMinParticipants(int minCount) {
  return queryFactory
      .select(room.id, roomParticipant.count())
      .from(room)
      .join(room.participants, roomParticipant)
      .groupBy(room.id)
      .having(roomParticipant.count().goe(minCount))
      .fetch();
}
```

---

## 6. DTO Projection

### 6.1. Projections.constructor() 방식 (권장)

```java
import com.querydsl.core.types.Projections;

public List<RoomSummaryDto> findRoomSummaries() {
  return queryFactory
      .select(Projections.constructor(
          RoomSummaryDto.class,
          room.id,
          room.title,
          room.status,
          roomParticipant.count()
      ))
      .from(room)
      .leftJoin(room.participants, roomParticipant)
      .groupBy(room.id, room.title, room.status)
      .fetch();
}
```

**RoomSummaryDto.java** (domain/response/ 하위):

```java
package com.comment.webcut.module.room.domain.response;

import com.comment.webcut.module.room.domain.value.RoomStatus;
import java.util.UUID;

public record RoomSummaryDto(
    UUID id,
    String title,
    RoomStatus status,
    Long participantCount
) {}
```

### 6.2. Projections.fields() 방식

필드명 기반 매핑 (setter 불필요, 필드 접근):

```java
public List<RoomSummaryDto> findRoomSummariesByFields() {
  return queryFactory
      .select(Projections.fields(
          RoomSummaryDto.class,
          room.id,
          room.title,
          room.status,
          roomParticipant.count().as("participantCount")
      ))
      .from(room)
      .leftJoin(room.participants, roomParticipant)
      .groupBy(room.id, room.title, room.status)
      .fetch();
}
```

### 6.3. @QueryProjection 방식

컴파일 타임 타입 안전성을 제공하지만, DTO가 QueryDSL에 의존하게 됩니다.

```java
// DTO 생성자에 @QueryProjection 추가
public record RoomSummaryDto(
    UUID id,
    String title,
    RoomStatus status,
    Long participantCount
) {
  @QueryProjection
  public RoomSummaryDto {}
}
```

```java
// 사용
public List<RoomSummaryDto> findRoomSummaries() {
  return queryFactory
      .select(new QRoomSummaryDto(
          room.id,
          room.title,
          room.status,
          roomParticipant.count()
      ))
      .from(room)
      .leftJoin(room.participants, roomParticipant)
      .groupBy(room.id, room.title, room.status)
      .fetch();
}
```

**권장**: 단순 조회는 `Projections.constructor()`, 타입 안전성이 중요하면 `@QueryProjection` 사용.

---

## 7. 페이징 처리

### 7.1. Spring Data Pageable 연동

```java
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.support.PageableExecutionUtils;

public Page<Room> searchRoomsWithPaging(RoomSearchCondition condition, Pageable pageable) {
  List<Room> content = queryFactory
      .selectFrom(room)
      .where(buildPredicate(condition))
      .orderBy(room.createdAt.desc())
      .offset(pageable.getOffset())
      .limit(pageable.getPageSize())
      .fetch();

  // Count 쿼리 최적화 (필요 시에만 실행)
  JPAQuery<Long> countQuery = queryFactory
      .select(room.count())
      .from(room)
      .where(buildPredicate(condition));

  return PageableExecutionUtils.getPage(content, pageable, countQuery::fetchOne);
}
```

### 7.2. 정렬 처리

```java
import com.querydsl.core.types.OrderSpecifier;
import org.springframework.data.domain.Sort;

private OrderSpecifier<?>[] getOrderSpecifiers(Sort sort) {
  return sort.stream()
      .map(order -> {
        if (order.getProperty().equals("createdAt")) {
          return order.isAscending() ? room.createdAt.asc() : room.createdAt.desc();
        }
        if (order.getProperty().equals("title")) {
          return order.isAscending() ? room.title.asc() : room.title.desc();
        }
        return room.createdAt.desc(); // 기본값
      })
      .toArray(OrderSpecifier[]::new);
}
```

---

## 8. 주의사항

### 8.1. N+1 문제

```java
// ❌ N+1 발생
List<Room> rooms = queryFactory.selectFrom(room).fetch();
rooms.forEach(r -> r.getParticipants().size()); // 추가 쿼리 발생

// ✅ Fetch Join 사용
List<Room> rooms = queryFactory
    .selectFrom(room)
    .leftJoin(room.participants).fetchJoin()
    .fetch();
```

### 8.2. 다중 컬렉션 Fetch Join 금지

```java
// ❌ MultipleBagFetchException 발생 가능
queryFactory
    .selectFrom(room)
    .leftJoin(room.participants).fetchJoin()
    .leftJoin(room.shoots).fetchJoin()  // 두 번째 컬렉션
    .fetch();

// ✅ 별도 쿼리로 분리하거나 BatchSize 설정
```

### 8.3. exists() vs count() 성능

```java
// ❌ 전체 카운트 (느림)
boolean exists = queryFactory.selectFrom(member).where(...).fetchCount() > 0;

// ✅ 존재 여부만 확인 (빠름)
boolean exists = queryFactory
    .selectOne()
    .from(member)
    .where(...)
    .fetchFirst() != null;
```

### 8.4. fetchResults() Deprecated

QueryDSL 5.0부터 `fetchResults()`는 deprecated입니다. 별도의 content/count 쿼리를 사용하세요.

```java
// ❌ Deprecated
QueryResults<Room> results = queryFactory.selectFrom(room).fetchResults();

// ✅ 권장
List<Room> content = queryFactory.selectFrom(room).offset(offset).limit(limit).fetch();
Long total = queryFactory.select(room.count()).from(room).fetchOne();
```

---

## 참조 문서

- [백엔드 코딩 표준](../CODING_STANDARD.md)
- [프로젝트 구조 가이드](../PROJECT_STRUCTURE.md)
- [QueryDSL 공식 문서](http://querydsl.com/static/querydsl/latest/reference/html/)

---

**문서 버전**: 1.0
**최종 업데이트**: 2026-01-24
