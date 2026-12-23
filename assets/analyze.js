import { LIBRARY_RULES, MANIFEST_NAMES, RULES, SOURCE_EXTENSIONS } from './rules.js';

function lineNumberAt(text, index) {
  return text.slice(0, index).split(/\r?\n/).length;
}

function lineAt(text, lineNumber) {
  return text.split(/\r?\n/)[lineNumber - 1]?.trim().slice(0, 220) ?? '';
}

function isCommentOrRuleMetadata(line) {
  const trimmed = line.trim();
  return trimmed.startsWith('//')
    || trimmed.startsWith('#')
    || trimmed.startsWith('*')
    || trimmed.startsWith('/*')
    || trimmed.startsWith('*/')
    || /^(title|pattern|recommendation|description)\s*:/.test(trimmed);
}

function fileKind(path) {
  const base = path.split(/[\\/]/).pop().toLowerCase();
  if (MANIFEST_NAMES.has(base)) return 'manifest';
  const dot = base.lastIndexOf('.');
  if (dot >= 0 && SOURCE_EXTENSIONS.has(base.slice(dot))) return 'source';
  return 'other';
}

/**
 * Analyze in-memory files. No network or filesystem access; safe to run in a browser.
 * @param {{path: string, text: string}[]} files
 */
export function analyzeFiles(files) {
  const findings = [];
  const libraries = [];
  const filesScanned = { source: 0, manifest: 0 };

  for (const file of files) {
    const kind = fileKind(file.path);
    if (kind === 'other' || typeof file.text !== 'string' || file.text.length > 2_000_000) continue;
    filesScanned[kind] += 1;
    const rel = file.path.replaceAll('\\', '/');

    if (kind === 'source') {
      const lines = file.text.split(/\r?\n/);
      for (const rule of RULES) {
        rule.pattern.lastIndex = 0;
        for (const match of file.text.matchAll(rule.pattern)) {
          const line = lineNumberAt(file.text, match.index ?? 0);
          if (isCommentOrRuleMetadata(lines[line - 1] ?? '')) continue;
          findings.push({
            ruleId: rule.id,
            title: rule.title,
            severity: rule.severity,
            file: rel,
            line,
            evidence: lineAt(file.text, line),
            recommendation: rule.recommendation
          });
        }
      }
    }

    if (kind === 'manifest') {
      const lower = file.text.toLowerCase();
      for (const library of LIBRARY_RULES) {
        if (lower.includes(library.name)) libraries.push({ ...library, file: rel });
      }
    }
  }

  const deduped = [...new Map(findings.map(f => [`${f.ruleId}:${f.file}:${f.line}`, f])).values()];
  const severityRank = { critical: 0, high: 1, medium: 2, low: 3 };
  deduped.sort((a, b) => severityRank[a.severity] - severityRank[b.severity] || a.file.localeCompare(b.file) || a.line - b.line);

  const counts = deduped.reduce((acc, f) => {
    acc[f.severity] = (acc[f.severity] ?? 0) + 1;
    return acc;
  }, { critical: 0, high: 0, medium: 0, low: 0 });

  return {
    generatedAt: new Date().toISOString(),
    filesScanned,
    summary: {
      totalFindings: deduped.length,
      ...counts,
      riskScore: Math.min(100, counts.critical * 25 + counts.high * 10 + counts.medium * 3 + counts.low)
    },
    findings: deduped,
    libraries: [...new Map(libraries.map(l => [`${l.ecosystem}:${l.name}:${l.file}`, l])).values()]
  };
}
