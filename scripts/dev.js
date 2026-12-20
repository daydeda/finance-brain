#!/usr/bin/env node
// Run the server and the tests together, both re-running on file changes. No dependencies.
'use strict';
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const serverArgs = ['--watch-path=server.js', '--watch-path=app/engine.js'];
if (fs.existsSync(path.join(root, '.env'))) serverArgs.push('--watch-path=.env');

function run(name, args) {
  const child = spawn(process.execPath, args, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
  for (const stream of [child.stdout, child.stderr]) {
    let rest = '';
    stream.on('data', (chunk) => {
      const lines = (rest + chunk).split('\n');
      rest = lines.pop();
      for (const line of lines) console.log(`[${name}] ${line}`);
    });
  }
  return child;
}

const children = [
  run('server', [...serverArgs, 'server.js']),
  run('test', ['--test', '--watch', 'tests/engine.test.js']),
];

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    children.forEach((c) => c.kill());
    process.exit(0);
  });
}
