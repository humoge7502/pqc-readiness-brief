# PQC Readiness Brief

A local-first post-quantum cryptographic readiness scanner and fixed-scope pilot offer.

The browser-based scanner runs entirely in the client. It inspects source files and dependency manifests for RSA, ECC, Diffie-Hellman, legacy hashes, and old TLS indicators, then generates JSON, Markdown, and HTML reports with file-and-line evidence.

**Boundary:** This is an inventory aid, not a penetration test, a complete cryptographic estate inventory, or a compliance certification. Findings require human validation.

The public offer is an email-first pilot. Payment collection is not enabled on the site.

Run locally:

```sh
python -m http.server 4173
```

Open http://127.0.0.1:4173/.

## License

MIT — see [LICENSE](LICENSE).
