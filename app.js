import { analyzeFiles } from './assets/analyze.js';
import { toHtml, toMarkdown } from './assets/report.js';

const SAMPLE_FILES = [{
  path: 'sample-repo/billing.js',
  text: [
    'import crypto from "node:crypto";',
    'const { privateKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });',
    'const ecdh = crypto.createECDH("prime256v1");',
    'const legacy = crypto.createHash("md5");',
    ''
  ].join('\n')
}];

const $ = (id) => document.getElementById(id);
const folderInput = $('folder-input');
const fileInput = $('file-input');
const statusBox = $('scan-status');
let current = null;

function setStatus(title, detail, busy = false) {
  $('status-title').textContent = title;
  $('status-detail').textContent = detail;
  $('scan-status').setAttribute('aria-busy', String(busy));
}

function esc(value) {
  return String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[c]));
}

function severityClass(severity) {
  return ['high', 'medium', 'low'].includes(severity) ? `sev-${severity}` : 'sev-low';
}

function render() {
  if (!current) return;
  const { result, label } = current;
  $('results').hidden = false;
  $('results-title').textContent = `Scan results — ${label}`;
  $('results-meta').textContent = `${result.filesScanned.source} source / ${result.filesScanned.manifest} manifest`;
  $('metric-total').textContent = result.summary.totalFindings;
  $('metric-high').textContent = result.summary.high + result.summary.critical;
  $('metric-medium').textContent = result.summary.medium;
  $('metric-score').textContent = result.summary.riskScore;
  const rows = result.findings.map(f => `
    <tr>
      <td><span class="sev ${severityClass(f.severity)}">${esc(f.severity)}</span></td>
      <td><span class="finding-title">${esc(f.title)}</span><span class="finding-rule">${esc(f.ruleId)}</span></td>
      <td><code>${esc(f.file)}:${f.line}</code></td>
      <td><code class="evidence-code">${esc(f.evidence)}</code></td>
    </tr>`).join('');
  $('findings-body').innerHTML = rows || '<tr><td colspan="4">No direct source or manifest indicators found. That is not a clean bill of health.</td></tr>';
  const libs = result.libraries;
  $('libraries-wrap').hidden = libs.length === 0;
  $('libraries-list').innerHTML = libs.map(l => `<li><code>${esc(l.name)}</code> · ${esc(l.ecosystem)} · ${esc(l.file)}</li>`).join('');
  $('result-cta').hidden = false;
  $('results').scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
}

function download(name, content, type) {
  const blob = new Blob([content], { type });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

async function readSelection(fileList, inputLabel) {
  const files = [...fileList];
  if (!files.length) return;
  try {
    setStatus('Reading the codebase…', 'Filtering to source files and manifests. Nothing leaves this tab.', true);
    const eligible = files.filter(f => f.size <= 2_000_000);
    const capped = eligible.slice(0, 1000);
    const skipped = files.length - capped.length;
    const loaded = [];
    for (const file of capped) {
      if (file.size > 2_000_000) continue;
      const path = file.webkitRelativePath || file.name;
      if (/(^|\/)(node_modules|\.git|dist|build|target|vendor|__pycache__)(\/|$)/.test(path)) continue;
      loaded.push({ path, text: await file.text() });
    }
    if (!loaded.length) {
      setStatus('No supported files in that selection.', 'Choose a repository containing source files or dependency manifests.', false);
      return;
    }
    const result = analyzeFiles(loaded);
    result.target = inputLabel || 'selected-codebase';
    current = { result, label: inputLabel || 'selected codebase' };
    render();
    setStatus('Scan complete.', `${result.filesScanned.source} source files and ${result.filesScanned.manifest} manifests inspected${skipped ? `; ${skipped} files skipped by the local limit` : ''}.`);
  } catch (error) {
    setStatus('The local scan could not finish.', error instanceof Error ? error.message : 'Choose a smaller set of files and try again.', false);
  }
}

$('choose-folder').addEventListener('click', () => folderInput.click());
$('choose-files').addEventListener('click', () => fileInput.click());
folderInput.addEventListener('change', async () => {
  if (folderInput.files.length) {
    const firstPath = folderInput.files[0].webkitRelativePath || '';
    await readSelection(folderInput.files, firstPath.split('/')[0] || 'selected-folder');
  }
});
fileInput.addEventListener('change', () => {
  if (fileInput.files.length) readSelection(fileInput.files, `${fileInput.files.length} selected file${fileInput.files.length === 1 ? '' : 's'}`);
});
$('sample-button').addEventListener('click', () => {
  const result = analyzeFiles(SAMPLE_FILES);
  result.target = 'sample-repo';
  current = { result, label: 'controlled sample' };
  render();
  setStatus('Sample scan complete.', 'This is a controlled fixture. It demonstrates the format—not a real customer result.');
});

$('download-html').addEventListener('click', () => {
  if (!current) return;
  download('pqc-readiness-brief.html', toHtml(current.result), 'text/html;charset=utf-8');
});
$('download-md').addEventListener('click', () => {
  if (!current) return;
  download('pqc-readiness-brief.md', toMarkdown(current.result), 'text/markdown;charset=utf-8');
});
$('download-json').addEventListener('click', () => {
  if (!current) return;
  download('pqc-readiness-brief.json', JSON.stringify(current.result, null, 2), 'application/json;charset=utf-8');
});

const drop = $('drop-panel');
['dragenter', 'dragover'].forEach(type => drop.addEventListener(type, event => {
  event.preventDefault();
  drop.classList.add('is-drag');
}));
['dragleave', 'drop'].forEach(type => drop.addEventListener(type, event => {
  event.preventDefault();
  drop.classList.remove('is-drag');
}));
drop.addEventListener('drop', event => {
  if (event.dataTransfer && event.dataTransfer.files.length) readSelection(event.dataTransfer.files, 'dropped files');
});
