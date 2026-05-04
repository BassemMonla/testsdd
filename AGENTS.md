<!-- SPECKIT START -->
For additional context about technologies to be used, project structure,
shell commands, and other important information, read the current plan:
[specs/001-photo-album-organizer/plan.md](specs/001-photo-album-organizer/plan.md)
<!-- SPECKIT END -->

# AGENTS.md

This file provides guidance to agents when working with code in this repository.

## SpecKit Project Structure

This is a **SpecKit** project using Bob integration for AI-assisted software development workflows.

### Non-Obvious Path Resolution

- **Feature directory resolution priority** (not obvious from file structure):
  1. `SPECIFY_FEATURE_DIRECTORY` env var (explicit override)
  2. `.specify/feature.json` "feature_directory" key (persisted by `/speckit.specify`)
  3. Branch-name-based prefix lookup in `specs/` directory
  
- **Repository root detection** prioritizes `.specify/` directory over `.git/` to prevent using parent git repos when SpecKit is initialized in a subdirectory

### Critical Branch Naming

- Feature branches MUST match: `NNN-feature-name` (3+ digits) or `YYYYMMDD-HHMMSS-feature-name` (timestamp)
- Git extension supports optional prefix stripping: `feat/004-name` → `004-name` for gitflow compatibility
- Branch validation can be bypassed if `.specify/feature.json` pins an existing feature directory

### PowerShell Script Execution

- All SpecKit commands run PowerShell scripts from `.specify/scripts/powershell/`
- Scripts use `-Json` flag for machine-readable output (required by Bob commands)
- Example: `.specify/scripts/powershell/setup-plan.ps1 -Json` returns paths as JSON
- For single quotes in args: use `'I'\''m Groot'` or double-quote: `"I'm Groot"`

### Template Resolution Strategy

Templates are resolved with composition support (not just simple override):
1. `.specify/templates/overrides/` (always replaces)
2. `.specify/presets/<preset-id>/templates/` (sorted by priority from `.registry`)
3. `.specify/extensions/<ext-id>/templates/`
4. `.specify/templates/` (core)

Presets support composition strategies: `replace`, `prepend`, `append`, `wrap` (requires PyYAML)

### Extension Hooks

- Hooks defined in `.specify/extensions.yml` execute before/after SpecKit commands
- Hook `condition` expressions are NOT evaluated by agents - left to HookExecutor
- Mandatory hooks (`optional: false`) auto-execute; optional hooks prompt user
- Git extension provides auto-commit hooks at workflow stages

### Agent Context Updates

- Phase 1 of planning MUST update the plan reference in `AGENTS.md` between `<!-- SPECKIT START -->` and `<!-- SPECKIT END -->` markers to point to the created plan file path

### File Path Rules

- Use **absolute paths** for filesystem operations
- Use **project-relative paths** for documentation and agent context file references
- Scripts operate from repo root; changing directories in terminals doesn't modify workspace directory
