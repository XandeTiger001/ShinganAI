# Project Structure

## Directory Organization

```
.
├── .kiro/                    # Kiro system configuration
│   └── steering/            # AI assistant steering documents
│       ├── product.md       # Product overview and purpose
│       ├── tech.md          # Technology stack and workflow
│       └── structure.md     # Project organization (this file)
└── kiro/                    # Main Kiro project content
    ├── prompts/             # AI prompt templates and definitions
    │   └── filter-adjustment.md
    └── steering/            # Workflow steering documents
        └── vision-system.md
```

## Naming Conventions

- **Files**: Use kebab-case for all Markdown files (e.g., `filter-adjustment.md`)
- **Directories**: Use lowercase with hyphens when needed
- **Content**: Keep filenames descriptive and purpose-focused

## Content Organization

### `.kiro/steering/`
System-level steering documents that guide AI assistant behavior across the entire project. These are automatically included in AI context.

### `kiro/prompts/`
Reusable prompt templates and definitions for specific AI tasks and workflows.

### `kiro/steering/`
Project-specific steering documents that provide guidance for particular workflows or domains within the project.

## File Management

- Keep steering documents concise but comprehensive
- Use clear section headers and bullet points for readability
- Focus on actionable guidance rather than lengthy explanations
- Maintain consistency in formatting across all Markdown files