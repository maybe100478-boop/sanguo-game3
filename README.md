# 천하통일 (game3)

모바일 세로 화면용 삼국지 게임. 기획은 [docs/기획서.md](docs/기획서.md), 진행은 [docs/진행기록.md](docs/진행기록.md).

## 실행

```powershell
npm.cmd install
npm.cmd run dev      # 개발 서버 (휴대폰도 같은 와이파이면 접속 가능)
npm.cmd test         # 규칙 시험
npm.cmd run build    # dist/ 에 배포용 파일
```

## 폴더

- `src/data/` 장수·성 같은 데이터
- `src/rules/` 그림 없는 순수 규칙 (시험 대상)
- `src/scenes/` Phaser 화면
- `src/ui/` HTML 창
- `src/assets.ts` 그림 파일 이름 관리 (도트 → 반실사 교체 지점)
- `public/assets/dot/` 도트 그림, `public/assets/card/` 카드 일러스트
- `tests/` 시험
