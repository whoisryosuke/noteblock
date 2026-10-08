/**
 * Minimal TS/JS transformer for e2e (P1.3). ts-jest's project-scoped transform
 * silently skips workspace `shared/*.ts` sources in this setup; per-file
 * transpile has no project scope, so it cannot refuse. Type safety still
 * comes from `pnpm typecheck`. Decorator metadata IS emitted (syntactic),
 * so Nest DI works. Plain `.js` (including pure-ESM deps like
 * `fractional-indexing`) is transpiled to CJS for the jest sandbox.
 */
const ts = require('typescript');

module.exports = {
  process(src, path) {
    if (!path.endsWith('.ts') && !path.endsWith('.js')) {
      return { code: src };
    }
    const out = ts.transpileModule(src, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2023,
        esModuleInterop: true,
        experimentalDecorators: true,
        emitDecoratorMetadata: true,
        inlineSourceMap: true,
        inlineSources: true,
      },
      fileName: path,
    });
    return { code: out.outputText };
  },
};
