const fs = require('fs');
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const projectRoot = __dirname;
const monorepoRoot = path.resolve(projectRoot, '../..');

const config = getDefaultConfig(projectRoot);

// Watch only packages/shared (avoid crawling .venv, services/, or apps/web/)
config.watchFolders = [path.resolve(monorepoRoot, 'packages/shared')];
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(monorepoRoot, 'node_modules'),
];

// Resolve TypeScript ESM-style ".js" relative imports (e.g. "./tokens/colors.js" -> ".ts")
const defaultResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName.startsWith('.') && moduleName.endsWith('.js')) {
    const originDir = path.dirname(context.originModulePath);
    const tsCandidate = path.resolve(originDir, moduleName.replace(/\.js$/, '.ts'));
    const tsxCandidate = path.resolve(originDir, moduleName.replace(/\.js$/, '.tsx'));
    if (fs.existsSync(tsCandidate)) {
      return { filePath: tsCandidate, type: 'sourceFile' };
    }
    if (fs.existsSync(tsxCandidate)) {
      return { filePath: tsxCandidate, type: 'sourceFile' };
    }
  }
  if (defaultResolveRequest) {
    return defaultResolveRequest(context, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

// Keep Metro single-worker on Windows / Node 24 to minimize virtual memory usage
config.maxWorkers = 1;

module.exports = config;
