사다리 게임 iPad/Web 버전

구성
- index.html
- style.css
- app.js
- manifest.webmanifest
- sw.js
- icons/
- bgm/

GitHub에 올릴 때는 이 폴더 안의 파일들을 저장소 루트 또는 별도 web 브랜치/폴더에 올리면 됩니다.
가장 단순한 배포 방식은 별도 저장소(예: ladder-game-web)를 만들고 이 폴더 안의 모든 파일을 루트에 업로드한 다음 GitHub Pages를 활성화하는 것입니다.

GitHub Pages 설정
1. 저장소 Settings
2. Pages
3. Build and deployment > Source: Deploy from a branch
4. Branch: main, Folder: /(root)
5. Save
6. 잠시 후 표시되는 https://<사용자이름>.github.io/<저장소이름>/ 주소로 접속

iPad
1. Safari에서 위 주소 접속
2. 공유 버튼
3. 홈 화면에 추가
4. 홈 화면의 사다리게임 아이콘 실행

주의
- iPad Safari는 사용자 동작 전 자동 BGM 재생을 제한합니다. 첫 화면을 한 번 터치하면 이후 BGM을 재생할 수 있습니다.
- 설정 저장/불러오기는 JSON 파일 다운로드/선택 방식입니다.
- 첫 방문 후 서비스 워커 캐시가 준비되면 일부 오프라인 사용도 가능합니다. 단, 최초 설치/업데이트 시 인터넷이 필요합니다.
