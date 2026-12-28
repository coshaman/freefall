const { spawnSync } = require('node:child_process')
const path = require('node:path')
const root = path.join(__dirname, '..')
for (const name of ['graphics', 'training', 'rules', 'options', 'regression', 'journey', 'sky', 'hard-sky']) {
  console.log('\n--- ' + name + ' ---')
  const result = spawnSync(process.execPath, ['tests/' + name + '.cjs'], {
    cwd: root, stdio: 'inherit', timeout: 90000
  })
  if (result.error) throw result.error
  if (result.status !== 0) process.exit(result.status || 1)
}
