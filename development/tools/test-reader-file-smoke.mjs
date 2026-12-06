// Backward-compatible Reader alias; all checks live in the shared runner.
process.argv.push('--reader-only');
await import('./test-file-mode.mjs');
