# 테스트 정책

## 기본 원칙
- 기본은 단위 테스트 (JUnit 5)
- 라이브러리: AssertJ, Mockito
- 통합 테스트는 필요 시에만 사용 (Spring Boot Test)
- 테스트 네이밍은 한글
- 구조는 Given / When / Then
- MR 올리기 전에 전체 테스트 실행

## 통합 테스트 적용 기준
- Service 계층에서 트랜잭션 연동이 중요한 로직
- Repository의 QueryDSL 또는 복잡 쿼리 검증
