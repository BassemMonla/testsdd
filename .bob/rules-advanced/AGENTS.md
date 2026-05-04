# Project Advanced Coding Rules (Non-Obvious Only)

## SpecKit-Specific Patterns

- **PowerShell script invocation**: Always use `-Json` flag when calling `.specify/scripts/powershell/*.ps1` scripts for machine-readable output
- **Path handling**: Use absolute paths for filesystem operations; project-relative paths only for documentation references
- **Template resolution**: Templates compose from multiple layers (overrides → presets → extensions → core) with strategies: `replace`, `prepend`, `append`, `wrap`
- **Feature directory resolution**: Follows priority: `SPECIFY_FEATURE_DIRECTORY` env var → `.specify/feature.json` → branch-name prefix lookup
- **Branch naming enforcement**: Feature branches must match `NNN-feature-name` (3+ digits) or `YYYYMMDD-HHMMSS-feature-name` unless `.specify/feature.json` pins a directory
- **Hook execution**: Extension hooks in `.specify/extensions.yml` auto-execute if `optional: false`; never evaluate `condition` expressions (left to HookExecutor)
- **Agent context updates**: Phase 1 planning MUST update plan reference between `<!-- SPECKIT START -->` and `<!-- SPECKIT END -->` markers in AGENTS.md

## PowerShell Escaping

- Single quotes in script args: use `'I'\''m Groot'` or double-quote: `"I'm Groot"`
- Scripts use `-LiteralPath` for paths with wildcard characters `[`, `]`, `*`, `?`

## Access to MCP and Browser Tools

This mode has access to MCP servers and browser automation tools for advanced workflows.