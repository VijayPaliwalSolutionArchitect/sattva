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

const localSvgDir = path.resolve(projectRoot, 'node_modules/react-native-svg');
const defaultResolveRequest = config.resolver.resolveRequest;

config.resolver.resolveRequest = (context, moduleName, platform) => {
  // Always pin react-native-svg to apps/mobile's Expo SDK 52 version (15.8.0)
  if (moduleName === 'react-native-svg' && fs.existsSync(localSvgDir)) {
    const pkg = JSON.parse(fs.readFileSync(path.join(localSvgDir, 'package.json'), 'utf8'));
    const entry = path.resolve(localSvgDir, pkg['react-native'] || pkg.main || 'src/index.ts');
    if (fs.existsSync(entry)) {
      return { filePath: entry, type: 'sourceFile' };
    }
  }

  // Resolve TypeScript ESM-style ".js" relative imports (e.g. "./tokens/colors.js" -> ".ts")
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
