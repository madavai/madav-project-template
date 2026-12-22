---
name: merge-and-report
description: Deliver a checked build. Push the branch, open the pull request, merge it by the rule of your role, and report what was completed. Use when a build has passed its checks.
---

# Merge and report

1. If the change makes `README.md` untrue (what the project is, how to try it, where things are), bring it up to date first.
   Then commit and push your branch, and open a pull request into `main`.
2. Merge by your role (`AGENTS.md`):
   - **Direct session**: when the owner says the build is good.
   - **Coordinator**: once the review has passed (the `reviewer` role, or yourself where `CLAUDE.md` says so) and the pull request's checks are green, without waiting for the owner. First check that no open pull request of another session touches the same files, and remove scratch files nothing reads.
   - **Worker**: never. Mark the pull request ready and report to the coordinator.
3. After a merge:
   - **Direct session**: the complete list of what was completed, in plain words, then next steps as a selectable prompt.
   - **Coordinator**: update the one link and the status file, then one short summary to the owner: what to try and where, and a picture of a new screen.
