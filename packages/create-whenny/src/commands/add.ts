/**
 * Add Command
 *
 * Add Whenny modules to an existing project.
 */

import fs from 'fs-extra'
import path from 'path'
import chalk from 'chalk'
import ora from 'ora'
import crypto from 'crypto'
import prompts from 'prompts'
import { MODULES, getModuleTemplate } from '../templates/index.js'
import { detectWhennyPath } from '../utils/detect.js'
import { writeDocsFile, getInstalledModules } from '../utils/docs-generator.js'
import { writeChecksums } from './update.js'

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

interface AddOptions {
  path?: string
  overwrite?: boolean
}

export async function add(
  modules: string[],
  options: AddOptions
): Promise<void> {
  const cwd = process.cwd()

  // Handle "all" special case
  if (modules.includes('all')) {
    modules = MODULES.map(m => m.name)
  }

  // If no modules specified, prompt for selection
  if (modules.length === 0) {
    const response = await prompts({
      type: 'multiselect',
      name: 'modules',
      message: 'Which modules would you like to add?',
      choices: MODULES.map(m => ({
        title: `${m.name} - ${m.description}`,
        value: m.name,
      })),
      hint: '- Space to select. Return to submit',
    })

    if (!response.modules || response.modules.length === 0) {
      console.log(chalk.gray('  No modules selected.'))
      return
    }

    modules = response.modules
  }

  // Validate module names
  const invalidModules = modules.filter(m => !MODULES.find(mod => mod.name === m))
  if (invalidModules.length > 0) {
    console.log(chalk.red(`  Unknown modules: ${invalidModules.join(', ')}`))
    console.log()
    console.log(chalk.gray('  Available modules:'))
    MODULES.forEach(m => {
      console.log(chalk.gray(`    - ${m.name}: ${m.description}`))
    })
    return
  }

  // Resolve all dependencies
  const originalModules = [...modules]
  modules = resolveAllDependencies(modules)

  // Detect whenny path
  let targetPath: string | undefined = options.path
  if (!targetPath) {
    targetPath = await detectWhennyPath(cwd) ?? undefined
  }

  if (!targetPath || !(await fs.pathExists(path.join(cwd, 'whenny.config.ts')))) {
    console.log(chalk.yellow('  Whenny not initialized. Run `npx create-whenny init` first.'))
    return
  }

  const fullPath = path.resolve(cwd, targetPath)

  // Validate that the resolved path is within the current working directory
  const relativePath = path.relative(cwd, fullPath)
  if (relativePath.startsWith('..') || path.isAbsolute(relativePath)) {
    console.log(chalk.red('  Target path must be within the current directory'))
    return
  }

  const spinner = ora('Adding modules...').start()

  try {
    // Ensure directory exists
    await fs.ensureDir(fullPath)

    // Adding a module must not replace an existing customized dependency.
    modules = modules.filter(name => originalModules.includes(name) ||
      !fs.existsSync(path.join(fullPath, name + '.ts')))

    // Check for existing files
    const existing: string[] = []
    for (const moduleName of modules) {
      const filePath = path.join(fullPath, `${moduleName}.ts`)
      if (await fs.pathExists(filePath)) {
        existing.push(moduleName)
      }
    }

    // Prompt for overwrite if files exist
    if (existing.length > 0 && !options.overwrite) {
      spinner.stop()
      const { confirm } = await prompts({
        type: 'confirm',
        name: 'confirm',
        message: `Overwrite existing files? (${existing.join(', ')})`,
        initial: false,
      })

      if (!confirm) {
        console.log(chalk.gray('  Cancelled.'))
        return
      }
      spinner.start()
    }

    // Write modules and compute checksums
    const checksums: Record<string, string> = {}

    // Read existing checksums if any
    const checksumPath = path.join(fullPath, '.whenny-checksums.json')
    if (await fs.pathExists(checksumPath)) {
      try {
        const existing = await fs.readJSON(checksumPath)
        Object.assign(checksums, existing)
      } catch {
        // Ignore malformed checksum file
      }
    }

    for (const moduleName of modules) {
      spinner.text = `Adding ${moduleName}...`
      const template = getModuleTemplate(moduleName, fullPath)
      if (!template) {
        spinner.warn(`Skipping unknown module: ${moduleName}`)
        continue
      }

      await fs.writeFile(path.join(fullPath, `${moduleName}.ts`), template)

      // Store checksum of the original template content
      checksums[moduleName] = crypto.createHash('sha256').update(template).digest('hex')
    }

    // Write checksums file
    spinner.text = 'Writing checksums...'
    await writeChecksums(fullPath, checksums)

    // Update index file
    spinner.text = 'Updating index.ts...'
    await updateIndexFile(fullPath, modules)

    // Regenerate documentation
    spinner.text = 'Updating documentation...'
    const allModules = await getInstalledModules(fullPath)
    await writeDocsFile(fullPath, allModules)

    spinner.succeed(`Added ${modules.length} module(s)`)

    console.log()
    console.log(chalk.green('  Added:'))
    modules.forEach(m => {
      console.log(chalk.gray(`    - ${targetPath}/${m}.ts`))
    })
    console.log(chalk.gray(`  Updated: Whenny-Dates-Agents.md`))
    console.log()
  } catch (error) {
    spinner.fail('Failed to add modules')
    console.error(error)
    process.exit(1)
  }
}

async function updateIndexFile(targetPath: string, newModules: string[]): Promise<void> {
  const indexPath = path.join(targetPath, 'index.ts')

  // Read existing index or create new
  let existingExports: string[] = []
  if (await fs.pathExists(indexPath)) {
    const content = await fs.readFile(indexPath, 'utf-8')
    const exportMatches = content.match(/export \* from '\.\/(\w+)\.js'/g)
    if (exportMatches) {
      existingExports = exportMatches.map(e => {
        const match = e.match(/from '\.\/(\w+)\.js'/)
        return match ? match[1] : ''
      }).filter(Boolean)
    }
  }

  // Merge with new modules
  const allModules = [...new Set([...existingExports, ...newModules])]
    .sort((a, b) => {
      // Core always first
      if (a === 'core') return -1
      if (b === 'core') return 1
      return a.localeCompare(b)
    })

  const imports = allModules
    .map(m => `export * from './${m}.js'`)
    .join('\n')

  const content = `/**
 * Whenny
 *
 * A modern date library for the AI era.
 * Own your code. Configure your voice. Never think about timezones again.
 *
 * @see https://whenny.dev
 */

${imports}

// Re-export the main whenny function as default
export { whenny as default } from './core.js'
`

  await fs.writeFile(indexPath, content)
}
