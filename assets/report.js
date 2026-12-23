const escapeHtml = (value) => String(value)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#039;');

const severityClass = (severity) => `severity-${escapeHtml(severity)}`;

export function toMarkdown(result) {
  const { summary, filesScanned, findings, libraries, generatedAt, target } = result;
  const findingRows = findings.length
    ? findings.map(f => `| ${f.severity.toUpperCase()} | ${f.ruleId} | \`${f.file}:${f.line}\` | ${f.evidence.replaceAll('|', '\\|')} |`).join('\n')
    : '| — | — | — | No direct crypto indicators found |';

  return `# Post-Quantum Cryptographic Readiness Brief

**Generated:** ${generatedAt}  
**Scan target:** \`${target}\`  
**Files inspected:** ${filesScanned.source} source, ${filesScanned.manifest} manifest

## Executive summary

The scan identified **${summary.totalFindings}** direct cryptographic findings:
**${summary.critical} critical**, **${summary.high} high**, **${summary.medium} medium**, and **${summary.low} low**.
The heuristic exposure score is **${summary.riskScore}/100**; this is an inventory signal, not a compliance certification.

## Evidence

| Severity | Rule | Location | Observed evidence |
|---|---|---|---|
${findingRows}

## Relevant crypto libraries

${libraries.length ? libraries.map(l => `- **${l.name}** (${l.ecosystem}) in \`${l.file}\`${l.note ? ` — ${l.note}` : ''}`).join('\n') : '- None identified in scanned manifests.'}

## Recommended next steps

1. Validate every finding with the owning team; automated matches are candidates, not proof of exploitability.
2. Build a complete cryptographic inventory across TLS, SSH, certificates, binaries, and configuration—not only source code.
3. Prioritise long-lived secrets and internet-facing key exchange under harvest-now-decrypt-later risk.
4. Plan hybrid migration: ML-KEM for key establishment and ML-DSA for signatures, following NIST and CNSA 2.0 guidance.
5. Re-scan after remediation and retain evidence for audit.

> **Scope:** This automated report covers source and dependency manifests only. It does not certify compliance or prove that every cryptographic asset was discovered.
`;
}

export function toHtml(result) {
  const { summary, filesScanned, findings, libraries, generatedAt, target } = result;
  const rows = findings.length
    ? findings.map(f => `<tr>
      <td><span class="badge ${severityClass(f.severity)}">${escapeHtml(f.severity)}</span></td>
      <td><code>${escapeHtml(f.ruleId)}</code><div class="muted">${escapeHtml(f.title)}</div></td>
      <td><code>${escapeHtml(f.file)}:${f.line}</code></td>
      <td><code>${escapeHtml(f.evidence)}</code></td>
    </tr>`).join('')
    : '<tr><td colspan="4">No direct crypto indicators found.</td></tr>';

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>PQC Readiness Brief</title>
<style>
:root{--ink:#10201b;--muted:#5b6b65;--paper:#f5f1e7;--card:#fffdf7;--line:#d8d2c2;--accent:#0d6b4f;--danger:#b23a2b}
*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.55 ui-sans-serif,system-ui,-apple-system,Segoe UI,sans-serif}
main{max-width:1000px;margin:0 auto;padding:48px 24px 80px}
h1{font:600 clamp(2rem,5vw,3.7rem)/1.05 Georgia,serif;margin:0 0 10px;max-width:800px}
h2{font:600 1.45rem Georgia,serif;margin:44px 0 12px}
.eyebrow{text-transform:uppercase;letter-spacing:.16em;font-size:.72rem;font-weight:700;color:var(--accent)}
.meta,.muted{color:var(--muted);font-size:.88rem}
.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:28px 0}
.metric{background:var(--card);border:1px solid var(--line);padding:18px;border-radius:10px}
.metric strong{display:block;font-size:1.9rem;line-height:1}
.metric span{color:var(--muted);font-size:.78rem;text-transform:uppercase;letter-spacing:.08em}
.score{background:var(--ink);color:var(--paper);border-radius:10px;padding:24px;margin:20px 0}
.score strong{font-size:2.8rem}
table{width:100%;border-collapse:collapse;background:var(--card);border:1px solid var(--line);font-size:.86rem}
th,td{text-align:left;vertical-align:top;padding:11px 12px;border-bottom:1px solid var(--line)}
th{font-size:.7rem;text-transform:uppercase;letter-spacing:.1em;color:var(--muted)}
code{font:0.82em ui-monospace,SFMono-Regular,Consolas,monospace;overflow-wrap:anywhere}
.badge{text-transform:uppercase;font-size:.66rem;font-weight:800;letter-spacing:.06em;padding:3px 7px;border-radius:4px;background:#eee}
.severity-high,.severity-critical{background:#f7d9d4;color:#792918}.severity-medium{background:#f3e6c8;color:#6b5115}.severity-low{background:#dfeadf;color:#294f32}
.note{border-left:4px solid var(--accent);padding:12px 16px;background:#e9f1ec;margin-top:24px}
@media(max-width:700px){.grid{grid-template-columns:repeat(2,1fr)}table{display:block;overflow-x:auto}main{padding-top:28px}}
@media print{body{background:white}main{padding:0}.score{background:#eee;color:#000}}
</style>
</head>
<body><main>
<div class="eyebrow">Q-Trust · Cryptographic Readiness</div>
<h1>Post-Quantum Readiness Brief</h1>
<div class="meta">Generated ${escapeHtml(generatedAt)} · Target <code>${escapeHtml(target)}</code> · ${filesScanned.source} source files and ${filesScanned.manifest} manifests inspected</div>
<div class="score"><div class="eyebrow" style="color:#9bd4ba">Heuristic exposure score</div><strong>${summary.riskScore}<span style="font-size:1rem">/100</span></strong><div>Inventory signal only; not a compliance certification.</div></div>
<div class="grid">
  <div class="metric"><strong>${summary.totalFindings}</strong><span>Findings</span></div>
  <div class="metric"><strong>${summary.critical}</strong><span>Critical</span></div>
  <div class="metric"><strong>${summary.high}</strong><span>High</span></div>
  <div class="metric"><strong>${summary.medium}</strong><span>Medium</span></div>
</div>
<h2>Evidence</h2>
<table><thead><tr><th>Severity</th><th>Rule</th><th>Location</th><th>Observed code</th></tr></thead><tbody>${rows}</tbody></table>
<h2>Crypto-relevant libraries</h2>
<p>${libraries.length ? libraries.map(l => `<code>${escapeHtml(l.name)}</code> (${escapeHtml(l.ecosystem)}) in <code>${escapeHtml(l.file)}</code>`).join('<br>') : 'None identified in scanned manifests.'}</p>
<h2>Recommended next steps</h2>
<ol>
<li>Validate every finding with the owning team; matches are candidates, not proof of exploitability.</li>
<li>Extend the inventory to TLS, SSH, certificates, binaries, and runtime configuration.</li>
<li>Prioritise long-lived secrets and internet-facing key exchange under harvest-now-decrypt-later risk.</li>
<li>Plan hybrid migration: ML-KEM for key establishment and ML-DSA for signatures, following NIST and CNSA 2.0 guidance.</li>
<li>Re-scan after remediation and retain evidence for audit.</li>
</ol>
<div class="note"><strong>Scope:</strong> This automated report covers source and dependency manifests only. It does not certify compliance or prove that every cryptographic asset was discovered.</div>
</main></body></html>`;
}
