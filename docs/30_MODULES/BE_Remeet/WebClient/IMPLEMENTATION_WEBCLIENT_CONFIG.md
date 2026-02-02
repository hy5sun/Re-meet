# WebClient 설정 및 사용 가이드 (다중 API 연동)

## Background / Context

Remeet 백엔드 서비스는 FastAPI, 외부 인공지능 API 등 다양한 외부 시스템과 통신해야 합니다. 기존에는 단일 `WebClient` 빈을 주입받아 사용하거나, 각 서비스에서 Base URL을 `@Value`로 관리하는 방식이 사용될 수 있었습니다.

하지만 다음과 같은 문제점이 발생할 수 있습니다:
- **단일 `WebClient` 빈 사용 시:** `WebClientConfig`에서 `baseUrl`을 미리 설정해두면 다른 외부 API 호출 시 매번 `baseUrl`을 재정의해야 하거나, `baseUrl`이 없는 제네릭 `WebClient`를 사용하면 서비스 계층에서 매번 완전한 URI를 구성해야 하는 번거로움이 있습니다.
- **Base URL 분산 관리:** 각 서비스에서 `@Value`로 Base URL을 관리하면 Base URL 변경 시 여러 파일을 수정해야 하며, 일관된 설정 관리가 어렵습니다.
- **재사용성 및 유연성 부족:** 외부 API마다 타임아웃, 커넥션 풀, 헤더 등 다른 설정이 필요한 경우, 단일 `WebClient`로는 대응이 어렵거나 코드가 복잡해집니다.

이러한 문제를 해결하고, 각 외부 API 연동의 독립성과 유지보수성을 높이기 위해 `WebClient` 설정 전략에 대한 가이드라인이 필요합니다.

## Decision

Remeet 프로젝트에서는 **API별로 독립적인 `WebClient` 빈을 `WebClientConfig`에 정의하고, `@Qualifier` 어노테이션을 사용하여 필요한 `WebClient` 인스턴스를 주입받아 사용하는 방식**을 채택합니다.

이 방식은 각 `WebClient` 인스턴스가 고유한 Base URL 및 기본 설정을 가지게 하여, 서비스 계층에서는 상대 경로만으로 API를 호출할 수 있도록 합니다.

### 1. `WebClientConfig.java` 설정

`backend/src/main/java/com/comment/webcut/common/config/WebClientConfig.java` 파일에 새로운 외부 API를 위한 `WebClient` 빈을 추가합니다.

-   **`@Value` 프로퍼티 추가:** `application.yml`에 정의될 새로운 API의 Base URL을 주입받을 필드를 추가합니다.
-   **새로운 `@Bean` 메서드 추가:** `@Bean` 어노테이션과 함께 고유한 이름을 가진 메서드를 정의하여 새로운 `WebClient` 빈을 생성합니다. 이때 `baseUrl`을 설정합니다.
-   **`@Primary` 및 `@Qualifier` 활용:**
    *   기존에 `WebClient` 타입으로만 주입받던 곳이 있다면, 그 빈에는 `@Primary` 어노테이션을 붙여 기본 `WebClient`로 동작하게 합니다.
    *   새로 추가하는 빈에는 `@Qualifier("빈이름")` 어노테이션을 명시하여, 주입 시 해당 빈을 명시적으로 선택할 수 있도록 합니다.

```java
// backend/src/main/java/com/comment/webcut/common/config/WebClientConfig.java
package com.comment.webcut.common.config;

import org.springframework.beans.factory.annotation.Qualifier; // @Qualifier import 추가
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary; // @Primary import 추가
import org.springframework.web.reactive.function.client.WebClient;

@Configuration
public class WebClientConfig {

    // FastAPI를 위한 Base URL
    @Value("${fastapi.base-url}")
    private String fastApiBaseUrl;

    // 다른 외부 API를 위한 Base URL (예시: SomeExternalApi)
    // application.yml에 'some-external-api.base-url=http://...' 와 같이 프로퍼티를 추가해야 합니다.
    // 기본값을 빈 문자열로 설정하여, 프로퍼티가 정의되지 않아도 애플리케이션 시작 시 오류가 나지 않도록 합니다.
    @Value("${some-external-api.base-url:}")
    private String someExternalApiBaseUrl;

    @Primary // WebClient 타입으로 주입 시 기본적으로 사용될 빈입니다. (기존 코드 호환성)
    @Bean("fastApiWebClient") // 빈의 고유한 이름 지정
    public WebClient fastApiWebClient() {
        return WebClient.builder()
            .baseUrl(fastApiBaseUrl)
            // .defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + someToken) // 필요시 기본 헤더 설정
            // .clientConnector(new ReactorClientHttpConnector(HttpClient.create().responseTimeout(Duration.ofSeconds(5)))) // 필요시 타임아웃 설정
            .build();
    }

    @Bean("someExternalApiClient") // 다른 외부 API를 위한 WebClient 빈
    public WebClient someExternalApiClient() {
        return WebClient.builder()
            .baseUrl(someExternalApiBaseUrl)
            // 이 WebClient에 특정한 설정을 추가할 수 있습니다.
            .build();
    }

    // 더 많은 외부 API가 필요하면 위와 같은 방식으로 빈을 추가합니다.
}
```

### 2. `application.yml` 설정

새롭게 추가하는 외부 API의 Base URL은 `backend/src/main/resources/application.yml` (또는 `application-dev.yml`, `application-stag.yml` 등 환경별 파일)에 정의해야 합니다.

```yaml
# application.yml 예시
fastapi:
  base-url: http://localhost:8000 # FastAPI 서버의 Base URL

some-external-api:
  base-url: https://api.some-external-service.com # 새로운 외부 API의 Base URL
```

### 3. 서비스 계층에서의 `WebClient` 사용

`WebClient`를 사용하고자 하는 서비스 클래스에서는 `@Qualifier` 어노테이션을 사용하여 특정 `WebClient` 빈을 주입받습니다.

```java
// backend/src/main/java/com/comment/webcut/module/yourdomain/application/YourService.java
package com.comment.webcut.module.yourdomain.application;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

import java.util.Map;

@Service
@RequiredArgsConstructor // Lombok을 사용하여 생성자 주입 간소화
public class YourService {

    // FastAPI 호출을 위한 WebClient 주입
    @Qualifier("fastApiWebClient") // WebClientConfig에 정의된 빈 이름 지정
    private final WebClient fastApiWebClient;

    // 새로운 외부 API 호출을 위한 WebClient 주입
    @Qualifier("someExternalApiClient") // WebClientConfig에 정의된 빈 이름 지정
    private final WebClient someExternalApiClient;

    // 생성자 (Lombok의 @RequiredArgsConstructor가 자동 생성)
    // public YourService(
    //      @Qualifier("fastApiWebClient") WebClient fastApiWebClient,
    //      @Qualifier("someExternalApiClient") WebClient someExternalApiClient) {
    //     this.fastApiWebClient = fastApiWebClient;
    //     this.someExternalApiClient = someExternalApiClient;
    // }

    /**
     * FastAPI를 호출하는 예시 메서드입니다.
     * @param data FastAPI로 전송할 데이터
     * @return Mono<String> FastAPI 응답
     */
    public Mono<String> callFastApiExample(Map<String, String> data) {
        return fastApiWebClient.post()
                .uri("/fastapi/endpoint") // fastApiWebClient에 baseUrl이 설정되어 있으므로 상대 경로만 사용
                .bodyValue(data)
                .retrieve()
                .bodyToMono(String.class);
    }

    /**
     * 새로운 외부 API (예: SomeExternalApi)를 호출하는 예시 메서드입니다.
     * @param requestBody 외부 API로 전송할 요청 본문
     * @return Mono<SomeApiResponseDto> 외부 API 응답 DTO
     */
    public Mono<SomeApiResponseDto> callSomeExternalApi(SomeApiRequestDto requestBody) {
        return someExternalApiClient.get()
                .uri("/data/resource") // someExternalApiClient에 baseUrl이 설정되어 있으므로 상대 경로만 사용
                // .header("X-Custom-Header", "value") // 필요시 헤더 추가
                .retrieve()
                .bodyToMono(SomeApiResponseDto.class); // 응답 DTO 타입 지정
    }
}
```

### 4. 응답/요청 DTO 정의 (`SomeApiRequestDto`, `SomeApiResponseDto` 예시)

서비스에서 외부 API와 통신할 때 사용될 요청(Request) 및 응답(Response) 데이터 전송 객체(DTO)를 정의해야 합니다. 프로젝트의 `DTO 규칙 (Rule 5)`에 따라 `record` 형식으로 `module/{domain}/dto/request` 또는 `module/{domain}/dto/response` 하위에 정의합니다.

```java
// SomeApiRequestDto.java (예시)
package com.comment.webcut.module.yourdomain.dto.request;

import jakarta.validation.constraints.NotBlank;

public record SomeApiRequestDto(
    @NotBlank String param1,
    int param2
) {}
```

```java
// SomeApiResponseDto.java (예시)
package com.comment.webcut.module.yourdomain.dto.response;

public record SomeApiResponseDto(
    String id,
    String status,
    String message
) {
    // 필요시 from() 팩토리 메서드 추가
}
```

## Why

이 방식은 다음과 같은 이유로 권장됩니다:
-   **일관된 설정 관리:** 모든 `WebClient` 관련 설정이 `WebClientConfig`에 중앙 집중화되어 관리됩니다.
-   **코드 간결성 및 가독성:** 서비스 계층에서는 각 `WebClient`가 특정 외부 API를 담당함을 명확히 알 수 있으며, `uri()` 메서드에는 상대 경로만 전달하면 되므로 코드가 간결해집니다.
-   **높은 유지보수성:** 외부 API의 Base URL이나 클라이언트 설정이 변경되더라도, `WebClientConfig`와 `application.yml`만 수정하면 되므로 서비스 코드를 건드릴 필요가 거의 없습니다.
-   **독립적인 설정:** 각 외부 API의 특성(인증, 타임아웃 등)에 맞춰 `WebClient`를 독립적으로 설정할 수 있습니다.

## Caution

-   `application.yml`에 `some-external-api.base-url`과 같은 프로퍼티가 올바르게 정의되어 있어야 합니다. 누락되거나 오타가 있을 경우 `WebClient` 생성에 문제가 발생하거나 API 호출이 실패할 수 있습니다.
-   `WebClientConfig`에 정의된 빈 이름(`fastApiWebClient`, `someExternalApiClient` 등)과 서비스 계층에서 `@Qualifier`에 사용된 이름이 정확히 일치해야 합니다.
-   `@Primary`는 하나의 기본 빈을 지정할 때만 유효합니다. 여러 빈에 `@Primary`를 사용하거나, `WebClient` 타입으로 주입받으려는 곳이 두 개 이상의 `@Primary` 빈을 찾을 경우 오류가 발생할 수 있습니다.

## Test Plan

-   **단위 테스트:** `YourService` 클래스를 테스트할 때 `@Qualifier`를 사용하여 주입된 `WebClient` 빈들을 Mocking하거나 Stubbing하여 외부 API 호출 로직을 검증합니다.
-   **통합 테스트:** 실제 외부 API가 동작하는 환경에서 `YourService`의 API 호출 메서드를 실행하여 정상적인 응답을 받는지 확인합니다.
-   **설정 검증:** `application.yml`에 프로퍼티를 의도적으로 누락시키거나 잘못된 값을 넣어 애플리케이션 시작 시 예상되는 오류가 발생하는지 확인합니다.

```
# docs/30_MODULES/BE_Remeet/WebClient/IMPLEMENTATION_WEBCLIENT_CONFIG.md
```
