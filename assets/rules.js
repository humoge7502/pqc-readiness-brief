export const SOURCE_EXTENSIONS = new Set([
  '.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs', '.py', '.go', '.java',
  '.kt', '.cs', '.rb', '.php', '.rs', '.swift', '.c', '.h', '.cpp', '.hpp'
]);

export const MANIFEST_NAMES = new Set([
  'package.json', 'package-lock.json', 'pnpm-lock.yaml', 'yarn.lock',
  'requirements.txt', 'pyproject.toml', 'poetry.lock', 'pipfile.lock',
  'go.mod', 'go.sum', 'pom.xml', 'build.gradle', 'build.gradle.kts',
  'cargo.toml', 'cargo.lock', 'gemfile.lock', 'composer.lock'
]);

export const SKIP_DIRS = new Set([
  '.git', 'node_modules', 'vendor', 'dist', 'build', 'target', '.venv',
  'venv', '__pycache__', '.next', 'coverage'
]);

export const RULES = [
  {
    id: 'PQ-001',
    title: 'RSA public-key cryptography',
    severity: 'high',
    pattern: /(?:generateKeyPair|generateKeyPairSync)\(\s*['"]rsa['"]|createSign\(\s*['"]RSA|RSACryptoServiceProvider|RSA_generate_key|PKCS1_v1_5|modulusLength\s*:\s*(?:1024|2048|3072|4096)/g,
    recommendation: 'Inventory every RSA use and plan migration to ML-KEM for key establishment and ML-DSA for signatures. RSA is quantum-vulnerable.'
  },
  {
    id: 'PQ-002',
    title: 'Elliptic-curve cryptography',
    severity: 'high',
    pattern: /createECDH\(\s*['"](?:prime256v1|secp256k1|secp256r1|P-256|P-384)['"]|\b(?:secp256k1|secp256r1|prime256v1|P-256|P-384)\b|\b(?:ECDSA|ECDH|EC_KEY)\b.*(?:sign|verify|generate|create)|(?:sign|verify|generate|create).*\b(?:ECDSA|ECDH)\b|EC_KEY_new/g,
    recommendation: 'Classical elliptic-curve key agreement and signatures are quantum-vulnerable. Map each protocol to ML-KEM or ML-DSA and verify library support.'
  },
  {
    id: 'PQ-003',
    title: 'Diffie-Hellman key exchange',
    severity: 'high',
    pattern: /createDiffieHellman|DH_generate|DiffieHellman\(\s*\d+|ECDHE\b/gi,
    recommendation: 'Replace classical DH/ECDHE with a hybrid or post-quantum key-establishment mechanism such as X25519MLKEM768 where supported.'
  },
  {
    id: 'PQ-004',
    title: 'Weak or outdated hash function',
    severity: 'medium',
    pattern: /createHash\(\s*['"](?:md5|sha-?1)['"]|\b(?:MD5|SHA-?1)\b/gi,
    recommendation: 'Replace MD5 and SHA-1 with SHA-256 or stronger; do not rely on legacy hashes for integrity or signatures.'
  },
  {
    id: 'PQ-005',
    title: 'Legacy TLS configuration',
    severity: 'medium',
    pattern: /TLSv1(?:\.0|\.1)|SSLv3|sslv3|tls1\.0|tls1\.1/gi,
    recommendation: 'Require TLS 1.2+ and prefer TLS 1.3 with hybrid post-quantum key exchange.'
  }
];

export const LIBRARY_RULES = [
  { name: 'node-forge', ecosystem: 'npm' },
  { name: 'crypto-js', ecosystem: 'npm' },
  { name: 'jsonwebtoken', ecosystem: 'npm', note: 'Check signing algorithms; RS/ES algorithms are quantum-vulnerable.' },
  { name: 'pycryptodome', ecosystem: 'pypi' },
  { name: 'cryptography', ecosystem: 'pypi' },
  { name: 'paramiko', ecosystem: 'pypi' },
  { name: 'openssl', ecosystem: 'native' },
  { name: 'bouncycastle', ecosystem: 'java' }
];
