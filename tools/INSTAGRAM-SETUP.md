# 인스타그램 자동 업로드 설정 (한 번만)

매일 12:41 UTC(헝가리 13:41)에 아직 안 올린 TOP 5 카드뉴스를 하나씩 자동으로 올립니다.
필요한 것: 인스타 프로페셔널 계정 + 액세스 토큰 1개 (GitHub 비밀 저장소 `IG_ACCESS_TOKEN`).

1. 인스타 계정 → 설정 → 계정 유형 → **프로페셔널 계정**(크리에이터)으로 전환
2. https://developers.facebook.com → 내 앱 → 앱 만들기 → 인스타그램 관련 사용 사례 선택
3. 앱 대시보드 → Instagram → "Instagram 로그인을 사용한 API 설정" → **액세스 토큰 생성** → 계정 추가 → 로그인 → 토큰 복사
   - 권한: instagram_business_basic, instagram_business_content_publish
   - 토큰은 반드시 **IGAA**로 시작해야 해요. EAA로 시작하면 페이스북 토큰이라 안 돼요.
   - "계정 추가"가 안 되면: 앱 역할 → 역할 → 사람 추가 → **Instagram 테스터**로 내 인스타 계정 추가 →
     인스타 앱 → 설정 → 웹사이트 권한 → 앱 및 웹사이트 → **테스터 초대 수락** 후 다시 시도
4. https://github.com/gyeonhunKim/hand-in-hand/settings/secrets/actions → New repository secret
   - Name: `IG_ACCESS_TOKEN` / Secret: 복사한 토큰

토큰은 60일짜리지만, 매일 실행할 때 자동으로 연장합니다.
테스트: GitHub → Actions → Instagram → Run workflow (dry_run 체크 = 올리지 않고 확인만).
