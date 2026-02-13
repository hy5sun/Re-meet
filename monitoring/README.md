# Webcut 모니터링 스택 구축 가이드

## 개요

Prometheus + Grafana(메트릭) + Loki + Promtail(로그) 모니터링 환경입니다.

| 서비스 | 역할 | 포트 |
|--------|------|------|
| Prometheus | 메트릭 수집 (CPU, 메모리, API 응답시간 등) | 9090 |
| Grafana | 대시보드 시각화 | 3000 |
| Loki | 로그 저장소 | 3100 |
| Promtail | Docker 컨테이너 로그 → Loki 전송 | - |

---

## 사전 조건

- 기존 서비스(`webcut-backend`, `webcut-ai`, `webcut-frontend`)가 `webcut-network`에서 실행 중일 것
- Docker, Docker Compose 설치되어 있을 것

---

## 1. 백엔드/AI 코드 변경사항 (이미 반영됨)

### Backend (Spring Boot)

**build.gradle** - 의존성 추가됨:
```gradle
implementation 'org.springframework.boot:spring-boot-starter-actuator'
implementation 'io.micrometer:micrometer-registry-prometheus'
```

**application.yml** - Actuator 설정 추가됨:
```yaml
management:
  endpoints:
    web:
      exposure:
        include: health,info,prometheus,metrics
  metrics:
    tags:
      application: webcut
```

**SecurityConfig.java** - `/actuator/**` 경로 인증 없이 접근 허용 추가됨

### AI Service (FastAPI)

**requirements.txt** - 패키지 추가됨:
```
prometheus-fastapi-instrumentator==7.0.2
```

**main.py** - Instrumentator 코드 추가됨 (`/metrics` 엔드포인트 자동 생성)

> 위 변경사항은 코드에 이미 반영되어 있으므로, 백엔드/AI 재배포만 하면 됩니다.

---

## 2. 배포 순서

### Step 1: 백엔드 & AI 서비스 재배포

Jenkins를 통해 기존 방식대로 백엔드/AI를 재배포합니다.

### Step 2: 메트릭 엔드포인트 확인

재배포 후 아래 URL에 접근해서 텍스트 데이터가 나오는지 확인합니다:

```bash
# Spring Boot 메트릭 확인
curl http://webcut-backend:8080/actuator/prometheus

# FastAPI 메트릭 확인
curl http://webcut-ai:8000/metrics
```

텍스트로 메트릭 데이터가 출력되면 성공입니다.

### Step 3: 모니터링 스택 실행

```bash
cd monitoring
docker compose up -d
```

### Step 4: 컨테이너 상태 확인

```bash
docker ps --filter "name=prometheus" --filter "name=grafana" --filter "name=loki" --filter "name=promtail"
```

4개 컨테이너 모두 `Up` 상태인지 확인합니다.

---

## 3. 호스트 Nginx 설정 (필수)

서버에 443, 22 포트만 열려있으므로, **호스트 Nginx에 Grafana 리버스 프록시를 추가**해야 합니다.

호스트 Nginx 설정 파일(보통 `/etc/nginx/sites-available/` 또는 `/etc/nginx/conf.d/`)에 아래 location 블록을 추가하세요:

```nginx
# Grafana 모니터링 대시보드
location /grafana/ {
    proxy_pass http://grafana:3000/grafana/;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}

# Grafana WebSocket (Live 기능용)
location /grafana/api/live/ {
    proxy_pass http://grafana:3000/grafana/api/live/;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
}
```

추가 후 Nginx 재시작:
```bash
sudo nginx -t && sudo systemctl reload nginx
```

---

## 4. 접속 정보

| 서비스 | URL | 계정 |
|--------|-----|------|
| Grafana | `https://i14a706.p.ssafy.io/grafana` | admin / admin (초기 비밀번호) |
| Prometheus | Docker 내부에서만 접근 (9090) | - |

> Grafana 첫 로그인 시 비밀번호 변경 화면이 나옵니다. 팀에서 사용할 비밀번호로 변경해주세요.

---

## 4. Grafana 사용법

### 메트릭 조회 (Prometheus)

1. Grafana 접속 → 좌측 메뉴 **Explore** 클릭
2. 상단 데이터소스 → **Prometheus** 선택
3. 예시 쿼리:
   - `http_server_requests_seconds_count` → API 요청 수
   - `jvm_memory_used_bytes` → JVM 메모리 사용량
   - `system_cpu_usage` → CPU 사용률
   - `hikaricp_connections_active` → DB 커넥션 풀 활성 수

### 로그 조회 (Loki)

1. Grafana 접속 → 좌측 메뉴 **Explore** 클릭
2. 상단 데이터소스 → **Loki** 선택
3. 예시 쿼리:
   - `{service="webcut-backend"}` → 백엔드 전체 로그
   - `{service="webcut-ai"}` → AI 서비스 전체 로그
   - `{service="webcut-backend"} |= "ERROR"` → 백엔드 에러 로그만

### 대시보드 추가 (선택)

1. Grafana 좌측 메뉴 → **Dashboards** → **Import**
2. 추천 대시보드 ID 입력 후 Load:
   - `4701` → JVM (Micrometer) 대시보드
   - `11159` → Spring Boot 대시보드

---

## 5. 폴더 구조

```
monitoring/
├── docker-compose.yml              # 모니터링 컨테이너 정의
├── prometheus/
│   └── prometheus.yml              # 스크래핑 대상 설정
├── loki/
│   └── loki-config.yml             # 로그 저장소 설정 (15일 보관)
├── promtail/
│   └── promtail-config.yml         # Docker 로그 수집 설정
└── grafana/
    └── provisioning/
        └── datasources/
            └── datasources.yml     # Prometheus + Loki 자동 등록
```

---

## 7. 포트 요약

**외부 포트를 추가로 열 필요 없습니다.** 호스트 Nginx를 통해 443 포트로 Grafana에 접근합니다.

| 포트 | 서비스 | 외부 노출 | 비고 |
|------|--------|-----------|------|
| 3000 | Grafana | X (Nginx 프록시) | `/grafana` 경로로 접근 |
| 9090 | Prometheus | X | Docker 내부 통신만 |
| 3100 | Loki | X | Docker 내부 통신만 |

---

## 7. 트러블슈팅

### Prometheus에서 Target이 Down으로 표시될 때
```bash
# Prometheus 타겟 상태 확인
curl http://localhost:9090/api/v1/targets
```
→ `webcut-backend`, `webcut-ai` 컨테이너가 같은 `webcut-network`에 있는지 확인

### 로그가 Loki에 안 들어올 때
```bash
# Promtail 로그 확인
docker logs promtail
```
→ `/var/run/docker.sock` 마운트가 정상인지 확인

### 모니터링 스택 재시작
```bash
cd monitoring
docker compose down
docker compose up -d
```

### 모니터링 스택 완전 삭제 (데이터 포함)
```bash
cd monitoring
docker compose down -v
```
