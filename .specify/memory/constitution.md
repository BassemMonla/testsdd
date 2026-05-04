<!--
Sync Impact Report:
- Version change: [CONSTITUTION_VERSION] → 1.0.0 (Initial constitution)
- Initial creation with 5 core principles
- Sections added: Core Principles, Development Standards, Governance
- Templates requiring updates: ✅ All templates aligned with initial constitution
- Follow-up TODOs: None
-->

# TestSDD Constitution

## Core Principles

### I. Documentation-First Development
Every feature begins with clear documentation before implementation. Specifications must define requirements, constraints, and success criteria. Documentation lives alongside code and evolves with it.

### II. Iterative Refinement
Development follows a structured workflow: specify → plan → implement → review. Each phase builds on the previous, with explicit gates for validation. Changes are incremental and traceable.

### III. Agent-Assisted Workflow
AI agents are first-class participants in the development process. Agent context files (AGENTS.md) must be maintained with non-obvious project knowledge. Agents follow SpecKit conventions for branch naming, path resolution, and template composition.

### IV. Git-Based Feature Tracking
Features are tracked through git branches with structured naming: `NNN-feature-name` (sequential) or `YYYYMMDD-HHMMSS-feature-name` (timestamp). Feature directories in `specs/` mirror branch structure. Branch validation is enforced unless explicitly overridden.

### V. Template Composition Over Override
Templates support layered composition (overrides → presets → extensions → core) with strategies: replace, prepend, append, wrap. This enables customization without losing base functionality. PyYAML required for advanced composition.

## Development Standards

### Path Conventions
- **Filesystem operations**: Use absolute paths
- **Documentation references**: Use project-relative paths
- **Script execution**: All scripts run from repository root

### PowerShell Integration
- Scripts in `.specify/scripts/powershell/` use `-Json` flag for machine-readable output
- Single quotes in arguments: use `'I'\''m Groot'` or double-quote: `"I'm Groot"`
- Scripts use `-LiteralPath` for paths with wildcard characters

### Extension Hooks
- Hooks in `.specify/extensions.yml` execute before/after workflow commands
- Mandatory hooks (`optional: false`) auto-execute without prompts
- Agents never evaluate hook `condition` expressions (delegated to HookExecutor)
- Git extension provides auto-commit hooks at workflow stages

## Governance

This constitution supersedes all other development practices. Amendments require:
1. Version bump following semantic versioning (MAJOR.MINOR.PATCH)
2. Documentation of rationale and impact
3. Propagation to dependent templates and documentation
4. Update of Sync Impact Report

All workflow commands must verify compliance with constitutional principles. Complexity must be justified against these principles. Agent context files (AGENTS.md) serve as runtime development guidance.

**Version**: 1.0.0 | **Ratified**: 2026-05-04 | **Last Amended**: 2026-05-04
