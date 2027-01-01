#!/usr/bin/env node

/**
 * Whenny CLI
 *
 * Copy editable date modules or run Whenny’s local MCP server.
 */

import { Command } from 'commander'
import chalk from 'chalk'
import { init } from './commands/init.js'
import { add } from './commands/add.js'
import { list } from './commands/list.js'
import { diff } from './commands/diff.js'
import { update } from './commands/update.js'
import { testInstall } from './commands/test-install.js'
import { mcp } from './commands/mcp.js'

declare const __CLI_VERSION__: string
const program = new Command()

program
  .name('whenny')
  .description('Copy editable TypeScript date modules or run Whenny’s local MCP server')
  .version(__CLI_VERSION__)

program
  .command('init')
  .description('Create whenny.config.ts and copy the modules you choose')
  .option('-y, --yes', 'Use the default modules: core, relative and smart')
  .option('--minimal', 'Copy only the core module')
  .option('--full', 'Copy all templates, including hooks that require React')
  .option('--path <path>', 'Path to add files (default: src/lib/whenny)')
  .action(init)

program
  .command('add')
  .description('Copy modules and their dependencies into an existing Whenny directory')
  .argument('[modules...]', 'Modules to add (e.g., relative smart timezone)')
  .option('--path <path>', 'Path to add files')
  .option('--overwrite', 'Overwrite existing files')
  .action(add)

program
  .command('list')
  .alias('ls')
  .description('List available modules')
  .option('--installed', 'Show only installed modules')
  .action(list)

program
  .command('diff')
  .description('Compare an installed file with this CLI’s template')
  .argument('<module>', 'Module to diff')
  .action(diff)

program
  .command('update')
  .description('Update installed modules')
  .argument('[modules...]', 'Modules to update (or "all")')
  .option('--force', 'Overwrite without prompting')
  .action(update)

program
  .command('remove')
  .alias('rm')
  .description('Remove a Whenny module')
  .argument('<module>', 'Module to remove')
  .action(async (module) => {
    console.log(chalk.yellow('Remove command coming soon'))
  })

program
  .command('test-install')
  .alias('test')
  .description('Run integration tests in a fresh project')
  .option('--keep', 'Keep the test directory after running')
  .option('--verbose', 'Show detailed output')
  .option('--output <path>', 'Custom path for results HTML')
  .action(testInstall)

program
  .command('mcp')
  .description('Run the bundled date tools as a local MCP server over stdio')
  .action(mcp)

program.parse()
