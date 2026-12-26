const state = { a: null, b: null, output: '', textEdits: new Map() };
const $ = (selector) => document.querySelector(selector);
const label = (ko, en) => document.documentElement.lang === 'en' ? en : ko;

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
  state.textEdits.clear();
  state.output = '';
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

function compareFiles(refreshRows = true) {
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
    const bIndex = index < state.b.units.length ? index : null;
    const edited = state.textEdits.has(index);
    let source = bIndex === null ? null : contentElement(state.b.units[bIndex], fieldB);
    if (edited) {
      source = xml.createElement('text');
      source.appendChild(xml.createTextNode(state.textEdits.get(index)));
    }
    const before = destination?.textContent || '';
    const incoming = source?.textContent || '';
    let status = 'OK';
    let warning = false;
    if (bIndex === null && !edited) {
      excluded += 1;
      status = label('미대응', 'Unmatched');
    } else if (!destination || !source) {
      status = !destination ? label('A Source 없음', 'Missing A Source') : label('B 영역 없음', 'Missing B text field');
      warning = true;
    } else {
      const result = writeTarget(unit, destination, template, source);
      if (result.ok) applied += 1;
      warning = result.warning;
      status = result.ok ? (warning ? label('OK · 태그 사이 텍스트 위치 확인', 'OK · check text placement around tags') : 'OK') : label('텍스트 없음', 'No text');
    }
    if (bIndex !== null) selected.add(bIndex);
    if (warning) warnings += 1;
    rows.push({ index, bIndex, before, incoming, status, warning });
  }

  state.output = new XMLSerializer().serializeToString(xml);
  $('#matchedCount').textContent = applied;
  $('#warningCount').textContent = warnings;
  $('#extraCount').textContent = `${excluded} / ${state.b.units.length - selected.size}`;
  const notes = [
    label(`원문 A는 ${outputUnits.length}개, 번역 B는 ${state.b.units.length}개입니다.`, `Source A has ${outputUnits.length} segments and translation B has ${state.b.units.length}.`),
    label('파일의 위에서부터 A 1번에 B 1번, A 2번에 B 2번처럼 짝을 맞춥니다.', 'Segments are paired from the top of each file, A 1 with B 1, A 2 with B 2, and so on.'),
    label('번역이 잘못 들어갔거나 비어 있다면, 해당 칸의 텍스트나 ‘—’를 더블클릭해 고쳐 주세요.', 'If a translation is incorrect or missing, double-click the text or the dash (—) to edit it.'),
  ];
  $('#compareNote').replaceChildren(...notes.map((note) => {
    const item = document.createElement('li');
    item.textContent = note;
    return item;
  }));
  if (refreshRows) renderRows(rows);
  $('#compareResult').classList.remove('hidden');
  return rows;
}

function createEditableText(row) {
  const text = document.createElement('div');
  text.textContent = row.incoming || '—';

  text.className = 'editable-target';
  text.tabIndex = 0;
  text.setAttribute('role', 'button');
  text.setAttribute('aria-label', label(`A ${row.index + 1}번 Target 텍스트 편집`, `Edit Target text for A segment ${row.index + 1}`));
  text.title = label('더블클릭하여 텍스트 편집', 'Double-click to edit text');
  const edit = () => {
    const editor = document.createElement('textarea');
    editor.className = 'target-text-input';
    editor.value = row.incoming;
    editor.setAttribute('aria-label', text.getAttribute('aria-label'));
    text.replaceWith(editor);
    const save = () => {
      if (editor.value !== row.incoming) state.textEdits.set(row.index, editor.value);
      const updated = compareFiles(false)?.[row.index];
      if (!updated) return;
      const status = editor.parentElement?.nextElementSibling;
      if (status) {
        status.textContent = updated.status;
        status.className = updated.warning ? 'status-warning' : 'status-ok';
      }
      editor.replaceWith(createEditableText(updated));
    };
    editor.addEventListener('blur', save, { once: true });
    editor.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        editor.removeEventListener('blur', save);
        editor.replaceWith(text);
        text.focus();
      } else if (event.key === 'Enter' && !event.shiftKey && !event.isComposing && event.keyCode !== 229) {
        event.preventDefault();
        editor.blur();
        $('#compareRows').children[row.index]?.querySelector('.editable-target')?.focus();
      }
    });
    editor.focus();
  };
  text.addEventListener('dblclick', edit);
  text.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      edit();
    }
  });
  return text;
}

function renderRows(rows) {
  const fragment = document.createDocumentFragment();
  rows.forEach((row) => {
    const element = document.createElement('div');
    element.className = 'compare-row';
    const number = document.createElement('div'); number.textContent = row.index + 1;
    const before = document.createElement('div'); before.textContent = row.before || '—';
    const incoming = document.createElement('div');
    incoming.append(createEditableText(row));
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
