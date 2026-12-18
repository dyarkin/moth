---
title: Templates, Variables, and Snippets
---

# Templates, Variables, and Snippets

Templates describe what files Moth should generate. Variables provide data for those templates. Snippets let templates reuse shared text.

## Templates

Templates live in:

```text
~/.moth/<module>/templates
```

A template's path inside `templates/` is preserved in the final target path.

Example with this config:

```yaml
moduleRoots:
  git: ~
```

Template:

```text
~/.moth/git/templates/.gitconfig
```

Module compiled file:

```text
~/.moth/git/.compiled/.gitconfig
```

Final target path after sync:

```text
~/.gitconfig
```

## Template Syntax

Moth renders templates with Nunjucks.

Example template:

```ini
{% raw %}
[user]
  name = {{ user.name }}
  email = {{ user.email }}
{% endraw %}
```

The `{% raw %}{{ ... }}{% endraw %}` parts read values from module variables.

## Variables

Variables live in `.yaml` files under:

```text
~/.moth/<module>/variables
```

Example:

```yaml
user:
  name: Example User
  email: user@example.com
```

Variables are available directly in templates:

```text
{% raw %}
{{ user.name }}
{% endraw %}
```

Moth reads all `.yaml` files in the module variables directory and merges them. Enabled presets are merged after base variables, so preset values override base values.

Current merging is shallow. If two files define the same top-level key, one value replaces the other. Prefer keeping each top-level key owned by one variable file.

## Snippets

Snippets live in:

```text
~/.moth/<module>/snippets
```

The snippet name is the path relative to `snippets/`, with the file extension removed from the final segment. Nested snippet names use `/` as the separator. Directories are only used for organization and are not snippets themselves.

Example file:

```text
~/.moth/shell/snippets/header.txt
```

Usage in a template:

```text
{% raw %}
{{ snippet("header") }}
{% endraw %}
```

Nested example file:

```text
~/.moth/shell/snippets/git/header.md
```

Usage in a template:

```text
{% raw %}
{{ snippet("git/header") }}
{% endraw %}
```

You can pass extra values to a snippet:

```text
{% raw %}
{{ snippet("section", { title: "Editor" }) }}
{% endraw %}
```

Snippet arguments override variables with the same name while rendering that snippet.

## Template Roles

Template roles matter when multiple modules produce the same target path.

By default, every template is a `base` template. A target path can have only one base contribution.

You can mark a template as a `fragment` in that module's `manifest.yaml`:

```yaml
templates:
  .config/example.conf:
    role: fragment
```

If another module contributes a base template to the same final target path, Moth writes the base first and appends fragments after it.

If more than one base contribution targets the same file, Moth reports a conflict.

## Conditional Templates

You can skip a template based on module variables. Add `enabledIf` to its entry in `manifest.yaml`:

```yaml
templates:
  .config/work.conf:
    enabledIf: profile == "work"
  .config/kitty/:
    enabledIf: os == "macos" and gui
```

`enabledIf` takes the same expression you would write in `{% raw %}{% if ... %}{% endraw %}`. You can also set it to `true` or `false`. Undefined variables are falsy.

If the expression is falsy, Moth does not compile the template. A key can point to a directory. The trailing `/` is optional. A disabled directory skips everything inside it, and entries for files inside it have no effect. If the directory condition is truthy, each file inside is checked on its own.

`role` is not allowed on a directory key.

Moth fails compilation if the expression is broken or if a key does not match anything in `templates/`.

`moth compile` and `moth sync` print a `Skipped` list for each module that skipped something. If a skipped template was linked before, `moth sync` removes its link.
