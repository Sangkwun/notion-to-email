# notion-to-email

Notion 페이지를 메일용 HTML 로 바꾸는 npm 라이브러리와 CLI 다. 이 저장소는 공개다. 고객 정보 · 토큰 · 내부 문서를 넣지 않는다.

## 일하는 법

- 검사는 `npm run typecheck`, `npm test`, `npm run build` 다.
- `main` 에 push 해도 npm 에는 나가지 않는다. 새 판은 `npm version <판>` 뒤에 `v*` 태그를 push 하면 `.github/workflows/publish.yml` 이 게시한다.
- `src/index.ts` 가 내보내는 것은 사용자와의 약속이다. 이 저장소에서 쓰지 않는다는 까닭으로 지우지 않는다.
- 메일의 모양을 바꾸면 `scripts/reference-page.mjs` 의 기대 목록과 README 의 「Supported Blocks」도 맞춘다. 매주 `notion-watch` 가 진짜 Notion 페이지로 그 목록을 확인한다.
- 아이콘은 `https://notionto.email` 의 `/images/` 와 `/icons/` 에서 읽는다. 새 아이콘은 웹 서비스에 먼저 배포한 뒤 라이브러리 판을 낸다.
- 웹 서비스(`../notion-to-email-client`)가 이 라이브러리를 쓴다. 그 저장소를 고치기 전에 거기 `CLAUDE.md` 를 읽는다.

## 구조

- `src/fetch.ts` 가 Notion 에서 페이지를 읽고, `src/render.ts` 가 그린다. `renderFromNotion` 은 둘을 잇고, `renderNotionEmail` 은 미리 읽은 자료를 그리기만 한다.
- `src/blocks/` 는 블록을 그리고, `children.ts` 가 종류마다 맞는 파일로 나눈다. `src/richtext/` 는 글자, `src/page/` 는 머리와 문서 틀이다.
- HTML 은 `src/html.ts` 의 도우미로만 만든다. 글자를 이스케이프하고 위험한 주소를 막는다. `footer` 와 `onUnsupportedBlock` 이 준 HTML 만 그대로 넣는다.
- Windows 의 Outlook 은 CSS 너비와 표를 감싼 링크를 무시한다. 그림에 `width` · `height` 속성을 넣고, 링크는 칸 안에 둔다.
