# Rise 360 XLIFF 트러블슈팅

Rise 360 코스에 기존 XLIFF 번역을 옮기는 브라우저 도구입니다. 번역을 넣을 코스에서 새로 내보낸 원문 XLIFF를 기준으로, 기존 번역 텍스트를 Target에 옮깁니다.

## 해결하는 오류

> **XLIFF translation file doesn't match the course**
>
> XLIFF translation files can only be imported to the same course they originated from. The files are unique to each piece of content.

다른 코스에서 내보낸 XLIFF를 가져오면 이 오류가 표시될 수 있습니다. 번역을 넣을 코스에서 원문 XLIFF를 새로 내보내 기준 파일로 사용하세요.

## 사용 방법

설치 없이 GitHub Pages에서 도구를 열 수 있습니다.

- [한국어](https://soogwon.github.io/rise360-xliff-troubleshooting/rise-360-xliff-troubleshooting.html)
- [English](https://soogwon.github.io/rise360-xliff-troubleshooting/rise-360-xliff-troubleshooting-en.html)

1. 번역을 넣을 Rise 360 코스에서 원문 XLIFF를 내보내고, 기존 번역 XLIFF를 준비합니다.
2. **A 기준 파일**에 새 원문 XLIFF를, **B 번역 파일**에 기존 번역 XLIFF를 선택합니다.
3. 미리보기에서 문서 순서대로 대응된 세그먼트를 확인합니다. 필요하면 행의 적용 텍스트를 더블클릭해 직접 편집합니다.
4. 결과 XLIFF를 다운로드하고, 원문 XLIFF를 내보냈던 같은 Rise 360 코스에 가져옵니다.

A의 Source와 태그·ID를 사용해 결과를 구성합니다. B에서 가져올 텍스트는 기본적으로 Target을 우선하며, Source 또는 Target을 직접 선택할 수도 있습니다. 모든 XLIFF 파일은 브라우저에서 로컬로 처리됩니다.

<details>
<summary>상태 안내</summary>

| 상태 | 표시되는 경우 |
| --- | --- |
| OK | 번역 텍스트가 A의 Target에 반영됐습니다. |
| OK · 태그 사이 텍스트 위치 확인 | 번역은 반영됐지만 태그 사이에서 텍스트가 나뉘는 방식이 달라, 결과에서 번역 위치를 확인해야 합니다. |
| 미대응 | 같은 순서의 B 세그먼트가 없고 직접 입력한 번역도 없습니다. 이 행은 원본 그대로 저장됩니다. |
| A Source 없음 | A 세그먼트에 Source가 없어 Target을 만들거나 갱신할 수 없습니다. |
| B 영역 없음 | B 세그먼트에 선택한 Source 또는 Target 영역이 없습니다. |
| 텍스트 없음 | B의 해당 영역은 있지만 옮길 텍스트가 없습니다. |

</details>

세그먼트 수가 다른 경우를 시험하려면 [A 원문 4개](./test-a-source-4.xlf)와 [B 번역 3개](./test-b-translation-3.xlf)를 사용하세요.

## English

This browser-based tool helps resolve the Rise 360 course mismatch error by transferring existing translation text into a fresh XLIFF export from the destination course.

1. Export a fresh source XLIFF from the destination course and select it as **file A**.
2. Select the existing translation XLIFF as **file B**.
3. Review the segments matched in document order. Double-click the text in any row to edit it directly.
4. Download the result and import it into the same Rise 360 course you exported file A from.

XLIFF files are processed locally in your browser.

<details>
<summary>Status guide</summary>

| Status | When it appears |
| --- | --- |
| OK | Translation text was written to A’s Target. |
| OK · check text placement around tags | The translation was written, but the text is split differently around tags. Review its placement. |
| Unmatched | There is no B segment at the same position and no manually entered translation. This row is saved unchanged. |
| Missing A Source | The A segment has no Source, so its Target cannot be created or updated. |
| Missing B text field | The B segment is missing the selected Source or Target field. |
| No text | The selected B field exists but contains no text to transfer. |

</details>
