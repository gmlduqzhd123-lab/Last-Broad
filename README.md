# 한려 FM, 정답이 먼저 나갔다

여수한려초 방송실에서 8분을 되감아 퀴즈 결승(1화)과 운동회 안내(2화)를 바로잡는 추리 게임.
빌드 없이 GitHub Pages(`main` 브랜치 루트)로 바로 배포된다: https://gmlduqzhd123-lab.github.io/Last-Broad/

## 파일

| 파일 | 내용 |
| --- | --- |
| `index.html`, `school.js`, `school-copy.js`, `school.css` | 1화 |
| `episode-2.html`, `episode-2.js`, `episode-2-copy.js`, `episode-2.css` | 2화 (`school.css`도 함께 씀) |
| `screen.js` | 두 화 공통: 메뉴 닫기(바깥·Esc), 전체 화면과 전자칠판 확대 |
| `sw.js` | 오프라인용 서비스 워커. 화면 파일은 설치 때, 녹음은 들어간 에피소드 것만 받는다 |
| `ys-install.js`, `ys-qr.js` | 앱 설치 안내, 교실 화면용 QR |
| `audio/`, `media/` | 녹음과 그림 |

## 고친 뒤 배포 전에

```sh
npm install                      # 처음 한 번 (Playwright 테스트 도구)
npx playwright install chromium  # 처음 한 번
npm run bump                     # 캐시 버전 올리기: sw.js VERSION과 HTML의 ?v= 를 같이 올림
npm test                         # 버전 일치 확인 + 휴대폰(320px, iPhone 세로·가로)·데스크톱 화면 테스트
npm run serve                    # http://localhost:4173/ 에서 직접 확인
```

- CSS·JS를 고쳤으면 `npm run bump`를 꼭 실행한다. 안 하면 이미 방문한 사람은 예전 파일을 계속 본다.
- 녹음을 새로 녹음하면 파일 이름을 바꾸고(`school-deadline-v6.mp3`처럼) `sw.js`의 `EPISODE_AUDIO` 목록도 고친다.
- 풀 리퀘스트와 `main` 푸시마다 GitHub Actions가 같은 테스트를 돌린다.

## 교실에서 쓸 때

- 전자칠판·TV에서는 메뉴의 **전체 화면**을 누르면 화면 크기에 맞춰 글자와 버튼이 함께 커진다.
- 공용 태블릿은 학생이 바뀔 때 메뉴의 **처음부터 다시**를 누른다. 이 기기·이 브라우저에 저장된 1화·2화 기록이 모두 지워진다.
- 기록은 기기의 브라우저 저장소(localStorage)에만 남고, 어디로도 전송되지 않는다.
