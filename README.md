# 우연의 선반 · 쇼와 그래픽 편집기

React + TypeScript + Vite + Canvas 2D 프로젝트입니다. 최신 소스를 독립된 로컬 작업 폴더로 옮겼습니다.

## IDE에서 열기

VS Code 또는 Cursor에서 이 폴더를 열거나 `wooyeon-studio.code-workspace`를 여세요.
Node.js 22 이상과 npm이 필요합니다. 이 컴퓨터에서 바로 실행할 수 있도록 의존성도 준비했습니다.

```sh
npm run dev
```

터미널의 로컬 주소(기본 http://127.0.0.1:5173)를 여세요. 파일을 수정하면 바로 반영됩니다.
다른 컴퓨터로 옮길 때는 node_modules를 제외하고 복사한 뒤 `npm ci`로 설치하세요.

## 빌드와 검증

```sh
npm run build
npm test
npm run preview
```

빌드 결과는 dist/에 생성됩니다. preview는 빌드 결과를 로컬에서 확인합니다.
테스트는 모티브, 중앙 배열, 고정 불규칙 회전, 스캘럽, 고해상도 렌더링의 색 일치를 검사합니다.

## 주요 파일

- src/main.tsx: 기능 패널, 팔레트 UI, 편집 상태, PNG 저장
- src/engine.ts: 패턴 배치, 모티브 도형, 경계, 비율, Canvas 렌더러
- src/style.css: 레이아웃과 반응형 스타일
- src/colors.json: 319색과 출처·군집 데이터
- scripts/import-colors.mjs: 분석 HTML에서 색 데이터를 다시 추출

색 데이터가 포함되어 있어 원본 HTML 없이 실행됩니다.
작업은 브라우저 localStorage에 저장됩니다. 로컬 주소와 배포 사이트의 저장 공간은 서로 다릅니다.
PNG는 작업면 해상도의 3배로 저장합니다.

## 배포

공개 사이트: https://jihee2217.github.io/wooyeon/

`main` 브랜치에 코드를 push하면 GitHub Actions가 테스트와 빌드를 실행한 뒤 GitHub Pages에 자동 배포합니다.
로컬에서 수정만 한 내용은 push하기 전까지 공개 사이트에 반영되지 않습니다.
GitHub 저장소: https://github.com/jihee2217/wooyeon

## 요소 그룹핑

- 캔버스 또는 레이어 목록에서 Shift+클릭으로 여러 요소를 선택합니다. 터치 환경에서는 `다중 선택` 버튼을 켠 뒤 요소를 누릅니다.
- `그룹 만들기` 또는 Cmd/Ctrl+G로 묶습니다. 그룹의 어느 요소를 눌러도 전체가 선택됩니다.
- 드래그로 함께 이동하고, 선택 프레임의 핸들로 상대 위치와 비율을 유지하며 크기를 조절합니다. 위쪽 핸들로 함께 회전합니다.
- `그룹 해제` 또는 Cmd/Ctrl+Shift+G로 해제합니다. Esc는 선택을 해제합니다.
- 그룹 정보는 프로젝트 저장·불러오기에 포함됩니다. Cmd/Ctrl+Z로 그룹 생성·해제와 변형을 취소할 수 있습니다.
