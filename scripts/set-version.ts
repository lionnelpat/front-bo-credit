const { execSync } = require('child_process');
const { writeFileSync, mkdirSync, existsSync } = require('fs');
const path = require('path');

const gitTag = execSync('git describe --tags --always').toString().trim();
const commitHash = execSync('git rev-parse --short HEAD').toString().trim();
const buildTime = new Date().toISOString();
const version = require('../package.json').version ?? '1.0.0'

const versionContent = `
/**
 * Auto-generated file by set-version.ts
 */
export const APP_VERSION = {
  version: '${version}',
  tag: '${gitTag}',
  commit: '${commitHash}',
  date: '${buildTime}'
};
`;

const filePath = 'src/environments/version.ts';
const dir = path.dirname(filePath);

if (!existsSync(dir)) {
  mkdirSync(dir, { recursive: true });
}

writeFileSync(filePath, versionContent);
