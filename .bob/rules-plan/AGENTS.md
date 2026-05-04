# Project Architecture Rules (Non-Obvious Only)

## SpecKit Workflow Architecture

- **Template composition layers**: Not a simple override system - templates compose from 4 layers with strategies (`replace`, `prepend`, `append`, `wrap`)
- **Feature directory resolution chain**: Hidden priority system: env var → JSON config → branch-name prefix lookup (not derivable from file structure)
- **Repository root priority**: `.specify/` directory intentionally prioritized over `.git/` to handle subdirectory initialization (prevents parent repo confusion)
- **Hook execution model**: Agents don't evaluate `condition` expressions - HookExecutor handles this (separation of concerns not obvious from YAML)
- **Branch naming as feature identifier**: Branch names aren't just git metadata - they're used to resolve feature directories in `specs/` (tight coupling)
- **Preset priority system**: `.specify/presets/.registry` controls template resolution order (not alphabetical as file structure suggests)
- **Path convention split**: Absolute paths for filesystem operations, project-relative for documentation (architectural decision, not technical limitation)
- **Agent context update requirement**: Phase 1 planning must update AGENTS.md markers - this is a workflow contract, not optional
- **PowerShell as integration layer**: All Bob commands route through PowerShell scripts with `-Json` flag (abstraction layer not obvious from command structure)
- **Extension hook optionality**: `optional: false` hooks auto-execute without prompts - this affects workflow automation behavior