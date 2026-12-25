"""The agent __NAME__.

Run it:    python agent.py "your question"
Check it:  python agent.py --check      (asks no model and needs no key)

It works in the folder it is started from. The key is read from ANTHROPIC_API_KEY in the environment.
"""

import asyncio
import json
import os
import sys
from pathlib import Path

from claude_agent_sdk import (
    AssistantMessage,
    ClaudeAgentOptions,
    ClaudeSDKError,
    ResultMessage,
    TextBlock,
    query,
)

# What the agent knows: its instructions and its skills, as a Claude plugin.
KNOWS = Path(__file__).resolve().parent / "agent"

# What the agent may do. It starts with reading alone. A tool that changes something is added on purpose.
TOOLS = ["Read", "Glob", "Grep"]


def skills() -> list[str]:
    """The agent's own skills, by the names Claude knows them under. No other skill is open to it."""
    name = json.loads((KNOWS / ".claude-plugin" / "plugin.json").read_text(encoding="utf-8"))["name"]
    return [f"{name}:{page.parent.name}" for page in sorted((KNOWS / "skills").glob("*/SKILL.md"))]


def options() -> ClaudeAgentOptions:
    return ClaudeAgentOptions(
        system_prompt=(KNOWS / "instructions.md").read_text(encoding="utf-8"),
        plugins=[{"type": "local", "path": str(KNOWS)}],
        skills=skills(),
        tools=[*TOOLS, "Skill"],
        allowed_tools=TOOLS,
        permission_mode="dontAsk",  # what is not listed above is refused, never asked
        max_turns=30,  # a run that goes round in circles stops
        # The agent brings everything it needs. The rules for building it, the settings, the connectors
        # and the memory of the person who runs it are not its own, so none of them is read.
        setting_sources=[],
        strict_mcp_config=True,
        env={"CLAUDE_CODE_DISABLE_AUTO_MEMORY": "1"},
    )


def faults() -> list[str]:
    """What would stop the agent from working, found without asking a model."""
    found = []
    try:
        if not options().system_prompt.strip():
            found.append("agent/instructions.md is empty")
    except (OSError, ValueError, KeyError) as error:
        found.append(f"agent/instructions.md or agent/.claude-plugin/plugin.json cannot be used: {error!r}")
    for folder in sorted(p for p in (KNOWS / "skills").glob("*") if p.is_dir()):
        page = folder / "SKILL.md"
        text = page.read_text(encoding="utf-8") if page.exists() else ""
        head = text.split("---")[1] if text.startswith("---") and text.count("---") >= 2 else ""
        if f"\nname: {folder.name}\n" not in head or "\ndescription: " not in head:
            found.append(f"agent/skills/{folder.name}/SKILL.md needs its name ({folder.name}) and a description at its top")
    return found


async def run(task: str) -> int:
    fault = None
    try:
        async for message in query(prompt=task, options=options()):
            if isinstance(message, AssistantMessage) and not message.error:
                for block in message.content:
                    if isinstance(block, TextBlock):
                        print(block.text)
            elif isinstance(message, ResultMessage) and message.is_error:
                fault = message.result or message.subtype
    except ClaudeSDKError as error:
        fault = fault or str(error)
    if fault:
        print(f"The run stopped: {fault}", file=sys.stderr)
        if not os.environ.get("ANTHROPIC_API_KEY"):
            print("No key was found in ANTHROPIC_API_KEY.", file=sys.stderr)
    return 1 if fault else 0


def main() -> int:
    if sys.argv[1:] == ["--check"]:
        found = faults()
        print("\n".join(found) or "The agent is in order.")
        return 1 if found else 0
    task = " ".join(sys.argv[1:]).strip()
    if not task:
        print('Say what you want: python agent.py "your question"', file=sys.stderr)
        return 2
    return asyncio.run(run(task))


if __name__ == "__main__":
    sys.exit(main())
