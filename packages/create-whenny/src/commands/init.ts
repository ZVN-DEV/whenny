/**
 * Init Command
 *
 * Initialize Whenny in a project by creating the config file
 * and adding core modules.
 */

import fs from 'fs-extra'
import path from 'path'
import chalk from 'chalk'
import ora from 'ora'
import prompts from 'prompts'
import { MODULES, getModuleTemplate, getConfigTemplate } from '../templates/index.js'
import { writeDocsFile } from '../utils/docs-generator.js'

/**
 * Resolve all dependencies for the given modules
 */
function resolveAllDependencies(modules: string[]): string[] {
  const resolved = new Set<string>()

  function addWithDeps(moduleName: string) {
    if (resolved.has(moduleName)) return
    const module = MODULES.find(m => m.name === moduleName)
    if (!module) return

    // Add dependencies first
    if (module.dependencies) {
      for (const dep of module.dependencies) {
        addWithDeps(dep)
      }
    }

    resolved.add(moduleName)
  }

  for (const mod of modules) {
    addWithDeps(mod)
  }

  // Sort: core first, then alphabetically
  return Array.from(resolved).sort((a, b) => {
    if (a === 'core') return -1
    if (b === 'core') return 1
    return a.localeCompare(b)
  })
}

interface InitOptions {
  yes?: boolean
  minimal?: boolean
  full?: boolean
  path?: string
}

export async function init(options: InitOptions): Promise<void> {
  console.log()
  console.log(chalk.bold('  Whenny: editable TypeScript date modules'))
  console.log()

  const cwd = process.cwd()
  const defaultPath = 'src/lib/whenny'

  // Check if already initialized
  const configPath = path.join(cwd, 'whenny.config.ts')
  if (await fs.pathExists(configPath)) {
    const { overwrite } = await prompts({
      type: 'confirm',
      name: 'overwrite',
      message: 'Whenny is already initialized. Reinitialize?',
      initial: false,
    })

    if (!overwrite) {
      console.log(chalk.gray('  Cancelled.'))
      return
    }
  }

  // Get configuration
  let targetPath = options.path ?? defaultPath
  let selectedModules: string[] = ['core']

  if (!options.yes && !options.minimal && !options.full) {
    const response = await prompts([
      {
        type: 'text',
        name: 'path',
        message: 'Where should Whenny files be installed?',
        initial: defaultPath,
      },
      {
        type: 'multiselect',
        name: 'modules',
        message: 'Which modules would you like to add?',
        choices: MODULES.filter(m => m.name !== 'core').map(m => ({
          title: `${m.name} - ${m.description}`,
          value: m.name,
          selected: ['relative', 'smart'].includes(m.name),
        })),
        hint: '- Space to select. Return to submit',
      },
    ])

    if (!response.path) {
      console.log(chalk.gray('  Cancelled.'))
      return
    }

    targetPath = response.path
    selectedModules = resolveAllDependencies(['core', ...(response.modules || [])])
  } else if (options.full) {
    selectedModules = MODULES.map(m => m.name)
  } else if (options.minimal) {
    selectedModules = ['core']
  } else {
    // Default with --yes flag
    selectedModules = resolveAllDependencies(['core', 'relative', 'smart'])
  }

  const spinner = ora('Initializing Whenny...').start()

  try {
    // Create directory
    const fullPath = path.resolve(cwd, targetPath)

    // Validate that the resolved path is within the current working directory
    const relativePath = path.relative(cwd, fullPath)
    if (relativePath.startsWith('..') || path.isAbsolute(relativePath)) {
      throw new Error('Target path must be within the current directory')
    }

    await fs.ensureDir(fullPath)

    // Write config file
    spinner.text = 'Creating whenny.config.ts...'
    await fs.writeFile(configPath, getConfigTemplate(fullPath))

    // Write core module (always included)
    spinner.text = 'Adding core module...'
    await writeModule('core', fullPath)

    // Write selected modules
    for (const moduleName of selectedModules) {
      if (moduleName === 'core') continue
      spinner.text = `Adding ${moduleName} module...`
      await writeModule(moduleName, fullPath)
    }

    // Write index file
    spinner.text = 'Creating index.ts...'
    await writeIndexFile(selectedModules, fullPath)

    // Generate documentation
    spinner.text = 'Generating documentation...'
    await writeDocsFile(fullPath, selectedModules)

    spinner.succeed('Whenny initialized successfully!')

    console.log()
    console.log(chalk.green('  Created:'))
    console.log(chalk.gray(`    - whenny.config.ts`))
    console.log(chalk.gray(`    - ${targetPath}/`))
    for (const moduleName of selectedModules) {
      console.log(chalk.gray(`      - ${moduleName}.ts`))
    }
    console.log(chalk.gray(`      - index.ts`))
    console.log(chalk.gray(`    - Whenny-Dates-Agents.md`))

    console.log()
    console.log(chalk.bold('  Usage:'))
    console.log()
    const modulePath = path.posix.join(relativePath.split(path.sep).join('/'), 'index.js')
    console.log(chalk.cyan(`    import { whenny } from ${JSON.stringify('./' + modulePath)}`))
    console.log()
    console.log(chalk.cyan(`    const start = whenny.utc('2027-01-31T12:00Z')`))
    console.log(chalk.cyan(`    start.add(1, 'month').md  // "Feb 28, 2027"`))
    console.log(chalk.cyan(`    start.md                  // "Jan 31, 2027"`))
    console.log()
    console.log(chalk.gray('  Add more modules:'))
    console.log(chalk.cyan('    npx create-whenny add timezone duration'))
    console.log()
  } catch (error) {
    spinner.fail('Failed to initialize Whenny')
    console.error(error)
    process.exit(1)
  }
}

async function writeModule(name: string, targetPath: string): Promise<void> {
  const template = getModuleTemplate(name, targetPath)
  if (!template) {
    throw new Error(`Unknown module: ${name}`)
  }

  await fs.writeFile(path.join(targetPath, `${name}.ts`), template)
}

async function writeIndexFile(modules: string[], targetPath: string): Promise<void> {
  const imports = modules
    .map(m => `export * from './${m}.js'`)
    .join('\n')

  const content = `/**
 * Whenny
 *
 * Editable TypeScript date modules. Set shared rules in whenny.config.ts.
 *
 * @see https://whenny.dev
 */

${imports}

// Re-export the main whenny function as default
export { whenny as default } from './core.js'
`

  await fs.writeFile(path.join(targetPath, 'index.ts'), content)
}
