# Spec Delta

## ADDED Requirements

### Requirement: Quoted text counts only when a shell runs it
The archive gate SHALL read a command's quoted text and heredoc bodies only when the command is a shell taking a script (`bash`, `sh` or `zsh` with `-c`, `powershell` or `pwsh` with `-Command`, `cmd /c`, `eval`, `Invoke-Expression`, or a heredoc fed to a shell). For every other command it SHALL read only the unquoted words and subshells.

#### Scenario: Archive named in a note
- **GIVEN** a kit project where `openspec/changes/add-x` has no `verify.md`
- **WHEN** the agent runs `node loose-ends.mjs add --text "run openspec archive add-x later"`
- **THEN** the gate lets the command through

#### Scenario: Search and heredoc
- **WHEN** the agent runs `grep -rn "openspec archive add-x" .`, or writes a file with `cat > notes.md <<EOF` whose body says `openspec archive add-x`
- **THEN** the gate lets the command through

#### Scenario: Archive through a shell
- **WHEN** the agent runs `bash -c "openspec archive add-x"`, `pwsh -Command "openspec archive add-x"` or `bash <<EOF` with `openspec archive add-x` in its body
- **THEN** it is gated like any other archive of `add-x`
