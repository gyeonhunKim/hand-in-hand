# 마케팅 키트 (2026-12-03~)

목표: 검색 유입이 생기기 전(앞으로 2~3개월) 동안 **사람이 직접 퍼뜨리는 유입**을 만든다.
원칙: 홍보 글 X → **질문에 답하고 링크는 하나만**. 계정은 사장님 본인 계정. 각 커뮤니티 규칙(셀프 프로모션 허용 여부)을 먼저 확인.

## 채널 우선순위
| 순위 | 채널 | 왜 | 사장님 시간 |
|---|---|---|---|
| 1 | **Reddit** (답변) | 신규 사이트도 바로 클릭이 옴, 검색에도 Reddit 글이 잘 뜸 | 하루 15분 |
| 2 | **Pinterest** | 이미 `/pinterest.xml` 핀 피드가 있음. 핀터레스트에서 RSS 자동 게시만 연결하면 끝 | 한 번 10분 |
| 3 | **Instagram** | 자동 업로드 워크플로 있음 (`tools/INSTAGRAM-SETUP.md`, 토큰 필요) | 한 번 20분 |
| 4 | 블로그 (hungary-dev-blo) | 유럽·헝가리 글 → KChingu 유럽 글로 utm 링크 | 주 1회 |
| 5 | Threads / X / Bluesky | 짧은 카드 공유 | 선택 |

## 2주 계획
- **1일차:** 서치 콘솔 색인 요청 10개 · Pinterest RSS 연결 · Reddit 계정 정리(댓글 이력 쌓기 시작)
- **1주차:** Reddit 질문 답변 하루 2~3개 (링크는 3개 중 1개만) · 블로그에 유럽 글 홍보 1편
- **2주차:** 반응 좋은 주제 확인 → 그 주제로 글 보강 · 인스타 자동 업로드 연결

## Reddit 답변 템플릿 (영어, 상황에 맞게 고쳐서)

**"택시 기사가 영어를 못 해요 / 주소를 어떻게 보여 줘요?"** (r/koreatravel, r/seoul)
> Korean here. Easiest trick: have your hotel's address in Korean (copy it from Naver Map) or just its phone number; drivers can type either into their navigation. Kakao T also sends the destination in Korean automatically. I made a free page that shows it full-screen in big Korean text, plus cards like "please turn on the meter" and "card payment": https://kchingu.net/show-korean/?utm_source=reddit

**"Is 'ni hao' racist?" / 유럽 아시아인 차별 토론** (r/AsianAmerican, r/asiantravel, r/solotravel)
> Korean living in Europe. For me it depends on tone, not the word. A kid on a scooter shouting it at me while laughing, or a group in Germany going "ching chang chong", that's mockery. But plenty of people say ni hao as a clumsy friendly hello, and I let those go. I wrote down how I tell them apart and what I do (mostly: walk away from groups, correct one-on-one): https://kchingu.net/posts/is-ni-hao-racist-korean-in-europe/?utm_source=reddit
> (토론 서브레딧은 링크를 싫어하는 곳이 많음. 링크 없이 경험만 써도 프로필 클릭이 옴.)

**"부다페스트 크리스마스 마켓 어디 가요?"** (r/travel, r/solotravel, r/europe 여행 스레드. r/budapest는 관광 홍보에 민감하니 링크 X)
> I live in Budapest. Two that matter: Vörösmarty tér (oldest, crafts) and St Stephen's Basilica (light show on the façade, small ice rink), 10 min apart. Weekday around 4–5 pm before the crowds; mulled wine cups have a deposit. Longer notes: https://kchingu.net/posts/budapest-christmas-market-guide/?utm_source=reddit

**"K-드라마 촬영지 어디 가 봐야 해요?"** (r/KDRAMA, r/kdramas, r/koreatravel)
> 촬영지 질문에 드라마 2~3개 장소를 구체적으로 답하고 마지막에: I keep a map of filming locations with how to get there: https://kchingu.net/filming-locations/?utm_source=reddit

**"한국 여행 처음, 뭐부터?"** (r/koreatravel)
> 구체 답변(T-money, K-ETA 여부, 서울 숙소 동네) + https://kchingu.net/posts/korea-trip-planning-guide/?utm_source=reddit

**"Mounjaro in Europe"** (r/Mounjaro, r/hungary 아닌 약 관련 서브. 의료 조언처럼 보이지 않게, 경험만)
> https://kchingu.net/posts/mounjaro-in-europe-prescription-guide/?utm_source=reddit

## 블로그(hungary-dev-blo) 홍보 글 아이디어
- "부다페스트 크리스마스 마켓, 외국인 친구용 영어 가이드도 만들었어요" → `?utm_source=devblog&utm_campaign=xmas`
- "택시 기사님께 보여 주는 한국어 카드 만든 이야기 (부업 개발일지)" → 개발 이야기 + `/show-korean/` 링크

## 측정
- 링크에 `utm_source`를 꼭 붙이기 → `/admin/` 통계에서 채널별 확인.
- 1주 뒤: 어느 채널·주제가 클릭을 만들었는지 보고 다음 글 주제 정하기.
