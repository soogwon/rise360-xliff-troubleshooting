# Rise 360 XLIFF 트러블슈팅

Rise 360 코스에 기존 XLIFF 번역을 옮기는 브라우저 도구입니다. 번역을 넣을 코스에서 새로 내보낸 원문 XLIFF를 기준으로, 기존 번역 텍스트를 Target에 옮깁니다.

## 해결하는 오류

> **XLIFF translation file doesn't match the course**
>
> XLIFF translation files can only be imported to the same course they originated from. The files are unique to each piece of content.

다른 코스에서 내보낸 XLIFF를 가져오면 이 오류가 표시될 수 있습니다. 번역을 넣을 코스에서 원문 XLIFF를 새로 내보내 기준 파일로 사용하세요.

## 사용 방법

저장소를 ZIP으로 다운로드해 압축을 풀거나 복제한 뒤, 원하는 언어의 HTML 파일을 브라우저에서 엽니다.

- [한국어](./rise-360-xliff-troubleshooting.html)
- [English](./rise-360-xliff-troubleshooting-en.html)

1. 번역을 넣을 Rise 360 코스에서 원문 XLIFF를 내보내고, 기존 번역 XLIFF를 준비합니다.
2. **A 기준 파일**에 새 원문 XLIFF를, **B 번역 파일**에 기존 번역 XLIFF를 선택합니다.
3. 미리보기에서 세그먼트 대응을 확인합니다. 초기 대응은 문서 순서 기준입니다. 필요하면 각 A 행에 적용할 B 세그먼트를 바꾸거나 해당 행을 제외합니다.
4. 결과 XLIFF를 다운로드하고, 원문 XLIFF를 내보냈던 같은 Rise 360 코스에 가져옵니다.

A의 Source와 태그·ID를 사용해 결과를 구성합니다. B에서 가져올 텍스트는 기본적으로 Target을 우선하며, Source 또는 Target을 직접 선택할 수도 있습니다. 모든 XLIFF 파일은 브라우저에서 로컬로 처리됩니다.

## English

This browser-based tool helps resolve the Rise 360 course mismatch error by transferring existing translation text into a fresh XLIFF export from the destination course.

1. Export a fresh source XLIFF from the destination course and select it as **file A**.
2. Select the existing translation XLIFF as **file B**.
3. Review the segment matches. Change the matching B segment or exclude any A row as needed.
4. Download the result and import it into the same Rise 360 course you exported file A from.

XLIFF files are processed locally in your browser.
