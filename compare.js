const state = { a: null, b: null, output: '', mapping: new Map() };
const $ = (selector) => document.querySelector(selector);
const label = (ko, en) => document.documentElement.lang === 'en' ? en : ko;
const mappingDialog = $('#mappingDialog');
const mappingChoice = $('#mappingChoice');
let activeRow;

mappingChoice.addEventListener('change', updateMappingPreview);
mappingDialog.addEventListener('close', () => {
  if (mappingDialog.returnValue !== 'apply' || !state.a || !state.b) return;
  state.mapping.set(activeRow, mappingChoice.value === '' ? null : Number(mappingChoice.value));
  compareFiles();
  $('#compareRows').children[activeRow]?.querySelector('button').focus();
});

setupFilePicker('a', '#fileA', '#dropA', '#nameA');
setupFilePicker('b', '#fileB', '#dropB', '#nameB');
$('#fieldB').addEventListener('change', compareFiles);
$('#downloadButton').addEventListener('click', downloadResult);
setupCompareLanguage(compareFiles);

function setupFilePicker(key, inputSelector, dropSelector, nameSelector) {
  const input = $(inputSelector);
  const drop = $(dropSelector);
  input.addEventListener('change', () => loadFile(key, input.files[0], nameSelector));
  ['dragenter', 'dragover'].forEach((type) => drop.addEventListener(type, (event) => {
    event.preventDefault(); drop.classList.add('dragging');
  }));
  ['dragleave', 'drop'].forEach((type) => drop.addEventListener(type, (event) => {
    event.preventDefault(); drop.classList.remove('dragging');
  }));
  drop.addEventListener('drop', (event) => loadFile(key, event.dataTransfer.files[0], nameSelector));
}

async function loadFile(key, file, nameSelector) {
  if (!file) return;
  const pending = { file };
  state[key] = pending;
  state.mapping.clear();
  state.output = '';
  if (mappingDialog.open) mappingDialog.close('cancel');
  $('#compareResult').classList.add('hidden');
  $(nameSelector).textContent = file.name;
  showError('');
  try {
    if (!/\.(xlf|xliff)$/i.test(file.name)) throw new Error(label('XLIFF 파일(.xlf, .xliff)을 선택해주세요.', 'Choose an XLIFF file (.xlf or .xliff).'));
    const text = await file.text();
    if (state[key] !== pending) return;
    const xml = new DOMParser().parseFromString(text, 'application/xml');
    const parseError = xml.querySelector('parsererror');
    if (parseError) throw new Error(label('XML 문법 오류가 있는 파일입니다.', 'The file contains invalid XML.'));
    const units = getUnits(xml);
    if (!units.length) throw new Error(label('번역 세그먼트를 찾지 못했습니다.', 'No translation segments were found.'));
    state[key] = { file, text, xml, units };
    $(nameSelector).textContent = file.name;
    compareFiles();
  } catch (error) {
    if (state[key] !== pending) return;
    state[key] = null;
    showError(error.message || label('파일을 읽지 못했습니다.', 'Could not read the file.'));
  }
}

function getUnits(xml) {
  const all = Array.from(xml.getElementsByTagName('*'));
  const transUnits = all.filter((node) => node.localName === 'trans-unit');
  if (transUnits.length) return transUnits;
  return all.filter((node) => node.localName === 'segment' || node.localName === 'ignorable');
}

function directChild(parent, name) {
  return Array.from(parent?.children || []).find((child) => child.localName === name) || null;
}

function contentElement(unit, preference) {
  const source = directChild(unit, 'source');
  const target = directChild(unit, 'target');
  if (preference === 'source') return source;
  if (preference === 'target') return target;
  return target?.textContent.trim() ? target : source;
}

function writeTarget(unit, source, template, incoming) {
  const targetName = source.prefix ? `${source.prefix}:target` : 'target';
  const draft = unit.ownerDocument.createElementNS(source.namespaceURI, targetName);
  draft.append(...Array.from(template.childNodes, (node) => node.cloneNode(true)));
  const result = replaceTextOnly(draft, incoming);
  if (result.ok) {
    const target = directChild(unit, 'target');
    if (target) target.replaceChildren(...draft.childNodes);
    else template.after(draft);
  }
  return result;
}

function textNodes(element) {
  if (!element) return [];
  const walker = element.ownerDocument.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  return nodes;
}

function replaceTextOnly(destination, source) {
  const destinationNodes = textNodes(destination);
  const sourceNodes = textNodes(source);
  if (!sourceNodes.length) return { ok: false, warning: true };
  if (!destinationNodes.length) {
    destination.appendChild(destination.ownerDocument.createTextNode(sourceNodes.map((node) => node.nodeValue).join('')));
    return { ok: true, warning: source.children.length > 0 };
  }
  const values = sourceNodes.map((node) => node.nodeValue);
  destinationNodes.forEach((node, index) => {
    node.nodeValue = index < destinationNodes.length - 1 ? (values[index] || '') : values.slice(index).join('');
  });
  return { ok: true, warning: destinationNodes.length !== sourceNodes.length };
}

function compareFiles() {
  if (!state.a?.units || !state.b?.units) return;
  const xml = new DOMParser().parseFromString(state.a.text, 'application/xml');
  const outputUnits = getUnits(xml);
  const fieldB = $('#fieldB').value;
  const rows = [];
  let warnings = 0;
  let applied = 0;
  let excluded = 0;
  const selected = new Set();

  for (let index = 0; index < outputUnits.length; index += 1) {
    const unit = outputUnits[index];
    const destination = directChild(unit, 'source');
    const template = directChild(unit, 'seg-source') || destination;
    const bIndex = state.mapping.has(index) ? state.mapping.get(index) : (index < state.b.units.length ? index : null);
    const source = bIndex === null ? null : contentElement(state.b.units[bIndex], fieldB);
    const before = destination?.textContent || '';
    const incoming = source?.textContent || '';
    let status = label('적용됨', 'Applied');
    let warning = false;
    if (bIndex === null) {
      excluded += 1;
      status = label('적용 제외', 'Excluded');
    } else if (!destination || !source) {
      status = !destination ? label('A Source 없음', 'Missing A Source') : label('B 영역 없음', 'Missing B text field');
      warning = true;
    } else {
      const result = writeTarget(unit, destination, template, source);
      if (result.ok) applied += 1;
      warning = result.warning;
      status = result.ok ? (warning ? label('적용됨 · 슬롯 다름', 'Applied · different text slots') : label('적용됨', 'Applied')) : label('텍스트 없음', 'No text');
    }
    if (bIndex !== null) selected.add(bIndex);
    if (warning) warnings += 1;
    rows.push({ index, bIndex, before, incoming, status, warning });
  }

  state.output = new XMLSerializer().serializeToString(xml);
  $('#matchedCount').textContent = applied;
  $('#warningCount').textContent = warnings;
  $('#extraCount').textContent = `${excluded} / ${state.b.units.length - selected.size}`;
  $('#compareNote').textContent = label(`A ${outputUnits.length}개, B ${state.b.units.length}개 · 처음에는 문서 순서로 대응합니다. 각 행에서 B 세그먼트를 바꾸거나 적용에서 제외할 수 있습니다.`, `A: ${outputUnits.length} segments, B: ${state.b.units.length} segments. Initial matches follow document order. You can change or exclude the match in each row.`);
  renderRows(rows);
  $('#compareResult').classList.remove('hidden');
}

function openMapping(row) {
  activeRow = row.index;
  $('#mappingTitle').textContent = label(`A ${row.index + 1}번의 대응 세그먼트`, `Match for A segment ${row.index + 1}`);
  const field = $('#fieldB').value;
  const options = state.b.units.map((unit, index) => {
    const text = contentElement(unit, field)?.textContent.trim().replace(/\s+/g, ' ') || label('텍스트 없음', 'No text');
    return new Option(`B ${index + 1} · ${text.slice(0, 100)}`, String(index));
  });
  mappingChoice.replaceChildren(new Option(label('적용 제외', 'Exclude'), ''), ...options);
  mappingChoice.value = row.bIndex === null ? '' : String(row.bIndex);
  updateMappingPreview();
  mappingDialog.returnValue = '';
  mappingDialog.showModal();
}

function updateMappingPreview() {
  const index = mappingChoice.value;
  $('#mappingPreview').textContent = index === ''
    ? label('이 A 세그먼트는 원본 그대로 저장됩니다.', 'This A segment will be saved as it appears in the original file.')
    : contentElement(state.b.units[Number(index)], $('#fieldB').value)?.textContent || label('텍스트 없음', 'No text');
}

function renderRows(rows) {
  const fragment = document.createDocumentFragment();
  rows.forEach((row) => {
    const element = document.createElement('div');
    element.className = 'compare-row';
    const number = document.createElement('div'); number.textContent = row.index + 1;
    const before = document.createElement('div'); before.textContent = row.before || '—';
    const incoming = document.createElement('div'); incoming.textContent = row.incoming || '—';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'mapping-button';
    button.textContent = row.bIndex === null ? label('제외됨 · 변경', 'Excluded · Change') : label(`B ${row.bIndex + 1}번 · 변경`, `B ${row.bIndex + 1} · Change`);
    button.setAttribute('aria-label', label(`A ${row.index + 1}번 대응 변경 (${button.textContent})`, `Change match for A segment ${row.index + 1} (${button.textContent})`));
    button.addEventListener('click', () => openMapping(row));
    incoming.prepend(button);
    const status = document.createElement('div'); status.textContent = row.status;
    status.className = row.warning ? 'status-warning' : row.bIndex === null ? 'status-excluded' : 'status-ok';
    element.append(number, before, incoming, status);
    fragment.append(element);
  });
  $('#compareRows').replaceChildren(fragment);
}

function downloadResult() {
  if (!state.output || !state.a) return;
  const blob = new Blob([state.output], { type: 'application/xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = state.a.file.name.replace(/(\.(?:xlf|xliff))$/i, '-replaced$1');
  link.click();
  URL.revokeObjectURL(url);
}

function showError(message) { $('#compareError').textContent = message; }
