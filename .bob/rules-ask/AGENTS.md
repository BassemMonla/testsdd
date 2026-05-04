# Project Documentation Rules (Non-Obvious Only)

## SpecKit Project Context

- **Repository root detection**: `.specify/` directory takes priority over `.git/` to prevent using parent repos when SpecKit is in a subdirectory
- **Feature directory resolution**: Not obvious from file structure - uses env var → `.specify/feature.json` → branch-name prefix lookup in `specs/`
- **Template composition**: Templates don't just override - they can compose using `prepend`, `append`, `wrap` strategies (requires PyYAML)
- **Hook conditions**: Agents never evaluate hook `condition` expressions in `.specify/extensions.yml` - left to HookExecutor
- **Branch naming patterns**: `NNN-feature-name` (3+ digits) or `YYYYMMDD-HHMMSS-feature-name` required unless `.specify/feature.json` pins directory
- **Git extension prefix stripping**: Supports gitflow patterns like `feat/004-name` → `004-name` (not obvious from extension name)
- **PowerShell script output**: All SpecKit scripts use `-Json` flag for machine-readable output (not documented in help text)
- **Path conventions**: Absolute paths for filesystem ops, project-relative for documentation (counterintuitive but enforced)
- **Agent context markers**: `<!-- SPECKIT START -->` and `<!-- SPECKIT END -->` in AGENTS.md are special - Phase 1 planning must update plan reference between them