const { spawnSync } = require('node:child_process');
const path = require('node:path');

const root = process.cwd();
const files = process.argv.slice(2).map((file) => path.resolve(file));
const backendPrefix = path.join(root, 'packages', 'backend', 'src') + path.sep;
const frontendPrefix = path.join(root, 'packages', 'frontend', 'src') + path.sep;
const backendFiles = files.filter((file) => file.startsWith(backendPrefix));
const frontendFiles = files.filter((file) => file.startsWith(frontendPrefix));

function runRelatedTests(workspace, changedFiles) {
  if (changedFiles.length === 0) {
    return;
  }

  const workspaceRoot = path.join(root, 'packages', workspace);
  const script = require.resolve('jest/bin/jest', { paths: [workspaceRoot] });
  const result = spawnSync(
    process.execPath,
    [script, '--runInBand', '--findRelatedTests', ...changedFiles.map((file) => path.relative(workspaceRoot, file))],
    { cwd: workspaceRoot, stdio: 'inherit' }
  );

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    process.exitCode = result.status || 1;
  }
}

runRelatedTests('backend', backendFiles);
runRelatedTests('frontend', frontendFiles);
