const translations = [
  ["상태 안내", "Status guide"],
  ["번역 텍스트가 A의 Target에 반영됐습니다.","Translation text was written to A’s Target."],
  ["OK · 태그 사이 텍스트 위치 확인","OK · check text placement around tags"],
  ["번역은 반영됐지만, 태그 사이에서 텍스트가 나뉘는 방식이 달라 번역 위치를 확인해야 합니다.","The translation was written, but the text is split differently around tags. Review its placement."],
  ["미대응","Unmatched"],
  ["같은 순서의 B 세그먼트가 없고 직접 입력한 번역도 없습니다. 이 행은 원본 그대로 저장됩니다.","There is no B segment at the same position and no manually entered translation. This row is saved unchanged."],
  ["A Source 없음","Missing A Source"],
  ["A 세그먼트에 Source가 없어 Target을 만들거나 갱신할 수 없습니다.","The A segment has no Source, so its Target cannot be created or updated."],
  ["B 영역 없음","Missing B text field"],
  ["B 세그먼트는 있지만, 가져오도록 선택한 Source 또는 Target이 없습니다.","The B segment exists, but its selected Source or Target field is missing."],
  ["텍스트 없음","No text"],
  ["B의 해당 영역은 있지만, 옮길 텍스트가 없습니다.","The selected B field exists but contains no text to transfer."],
  ["선택한 XLIFF 파일은 내 기기의 브라우저에서만 처리되며, 서버로 전송되지 않습니다.", "Your XLIFF files are processed locally in your browser and are never sent to a server."],
  ["Rise 360 XLIFF 트러블슈팅","Rise 360 XLIFF Troubleshooting"],
  ["트러블슈팅","Troubleshooting"],
  ["다른 코스에서 내보낸 번역 XLIFF를 import 할 때 아래 오류가 표시됩니다. 번역이 들어가야 하는 코스에서 새로 내보낸 원문 XLIFF에 기존 번역 텍스트를 옮겨 해결할 수 있습니다.","This error appears when you import a translation XLIFF exported from another course. To resolve it, transfer the existing translation into a fresh source XLIFF export from the course you want to translate."],
  ["오류 해결 순서","How to resolve the error"],
  ["파일 준비","Prepare the files"],
  ["가져올 Rise 360 코스에서 원문 XLIFF를 다시 내보내고, 옮길 번역이 담긴 XLIFF를 확보합니다.","Export a fresh source XLIFF from the destination Rise 360 course and locate the XLIFF containing the existing translation."],
  ["파일 업로드","Upload the files"],
  ["A 기준 파일에는 새 원문 XLIFF를, B 번역 파일에는 기존 번역 XLIFF를 올립니다.","Upload the fresh source XLIFF as file A and the existing translation XLIFF as file B."],
  ["A/B 파일 선택으로 이동","Go to file selection"],
  ["대응 확인 및 다운로드","Review matches and download"],
  ["미리보기에서 번역을 확인하고, 필요한 텍스트를 더블클릭해 수정한 뒤 결과를 다운로드합니다.","Review the translations in the preview. Double-click any text you need to edit, then download the result."],
  ["Rise 360에서 import","Import into Rise 360"],
  ["다운로드한 XLIFF를 원문 XLIFF를 내보냈던 같은 코스에 import 합니다.","Import the downloaded XLIFF into the same course you exported the source XLIFF from."],
  ["기준 파일","Source file"],
  ["가져올 Rise 360 코스에서 새로 내보낸 원문 XLIFF","Fresh source XLIFF export from the destination Rise 360 course"],
  ["A 파일 선택","Choose file A"],
  ["번역 파일","Translation file"],
  ["A에 옮길 번역 텍스트가 들어 있는 XLIFF","XLIFF containing the translation to transfer to file A"],
  ["B 파일 선택","Choose file B"],
  ["가져올 영역","Text to transfer"],
  ["자동 (Target 우선)","Auto (prefer Target)"],
  ["대응 세그먼트 수","Matched segments"],
  ["구조 주의","Structure warnings"],
  ["미대응 A / 미대응 B","Unmatched A / Unmatched B"],
  ["수정된 xliff 다운로드","Download updated XLIFF"],
  ["A Target에 넣을 B 텍스트","B text for A Target"],
  ["상태","Status"],
  ["페이지 언어","Page language"],
  ["원문 및 번역 XLIFF 선택","Select source and translation XLIFF files"],
  ["Articulate에서 내보낸 XLIFF를 기준으로 기존 번역을 옮기는 트러블슈팅 도구","Transfer an existing translation to a fresh XLIFF export from Rise 360."],
];

function setupCompareLanguage(onChange) {
  const links = document.querySelectorAll('.rise-language a');
  const initialLanguage = document.documentElement.lang;
  const initialIndex = initialLanguage === 'en' ? 1 : 0;
  const byText = new Map(translations.map((pair) => [pair[initialIndex], pair]));
  const textBindings = [];
  const walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const original = node.data.trim();
    const pair = byText.get(original);
    if (pair) textBindings.push({ node, original, format: node.data, pair });
  }
  const attributeBindings = [];
  for (const [selector, attribute] of [
    ['.rise-language', 'aria-label'],
    ['#fileUpload', 'aria-label'],
    ['meta[name="description"]', 'content'],
  ]) {
    const element = document.querySelector(selector);
    const pair = byText.get(element.getAttribute(attribute));
    if (pair) attributeBindings.push({ element, attribute, pair });
  }

  const preferenceKey = 'rise360-xliff-language';

  function applyLanguage(link) {
      const language = link.hreflang;
      const index = language === 'en' ? 1 : 0;
      for (const { node, original, format, pair } of textBindings) {
        node.data = format.replace(original, pair[index]);
      }
      for (const { element, attribute, pair } of attributeBindings) {
        element.setAttribute(attribute, pair[index]);
      }
      document.documentElement.lang = language;
      document.querySelector('.compare-intro h1 span').lang = language;
      for (const option of links) {
        if (option === link) option.setAttribute('aria-current', 'page');
        else option.removeAttribute('aria-current');
      }
      onChange();
  }

  const pageUrl = new URL(location.href);
  const requestedLanguage = pageUrl.searchParams.get('lang');
  const hasLanguageParam = requestedLanguage === 'ko' || requestedLanguage === 'en';
  let preferredLanguage = requestedLanguage;
  if (!hasLanguageParam) {
    try {
      preferredLanguage = localStorage.getItem(preferenceKey);
    } catch {
      // Keep the page language when browser storage is blocked.
    }
  }
  const preferredLink = Array.from(links).find((link) => link.hreflang === preferredLanguage);
  if (preferredLink && preferredLanguage !== initialLanguage) applyLanguage(preferredLink);

  for (const link of links) {
    link.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      try {
        localStorage.setItem(preferenceKey, link.hreflang);
      } catch {
        // Language switching still works for the current page.
      }
      if (hasLanguageParam) {
        const currentUrl = new URL(location.href);
        currentUrl.searchParams.set('lang', link.hreflang);
        history.replaceState(history.state, '', currentUrl);
      }
      if (link.hreflang !== document.documentElement.lang) applyLanguage(link);
    });
  }
}
