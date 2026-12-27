# Trial: a hook message after a command has finished

Date: 2026-12-27. Windows 11, Claude Code `claude -p` with the Haiku model, in a throwaway project.
For the change `offer-close-after-archive`, task 1.1.

**Question:** does `additionalContext` from a PostToolUse hook reach the agent, for Bash and for PowerShell, and does the hook stay quiet after a failed command?

**How:** a project hook on `Bash|PowerShell` returned a different label per tool. The agent ran one Bash command, one PowerShell command and one Bash command that fails, then reported the label it was given for each.

| Step | Hook ran | Label the agent reported |
|---|---|---|
| Bash, succeeds | yes | the Bash label |
| PowerShell, succeeds | yes | the PowerShell label |
| Bash, exit code 2 | no | none |

**Result:** works as the Claude Code hooks reference says (https://code.claude.com/docs/en/hooks). The hook input had `tool_name`, `tool_input`, `tool_response` and `cwd`.

**Not checked:** commands the user runs with `!` in the prompt. `/kit:next` covers an archive done by hand.
