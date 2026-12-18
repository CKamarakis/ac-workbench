---
title: Parallel agents and the single Now
date: 2026-12-18
tags:
  - roadmap
  - parallel-agents
  - multi-user
source: text
---

After updating Acme to kit 2.2, I started 3 agents to work on 3 different things. All of them got stuck asking to do the same thing, even when I told them "no, do the other thing". When I asked for the status, each one answered with what's on the roadmap.

In the kit repo the same thing happened: exploring a new idea (design system) hit "work only on Now" and the drift rule. I want the roadmap to let different agents work on different parts that don't touch each other.

Findings so far:
- The "work only on Now" rule outranks the user's direct instruction. The user's instruction should win.
- Status and next read one shared Now. An agent has no "my track".
- M18 added switching between two tracks, not running them at the same time.
- Policy options raised: several active milestones (drift only outside all of them), exploring and capturing never count as drift, one worktree per track, or keep as is.

Related: several people working on the same repo has been a limitation so far. Same root (one person, one Now), plus merge clashes on roadmap files and decisions owned by a name.
