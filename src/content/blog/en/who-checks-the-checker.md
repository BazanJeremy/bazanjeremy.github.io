---
title: "Who checks the checker? Independence of testing meets coding agents"
date: 2026-12-01
tag: "AI & QA"
excerpt: "The Claude Code team described how it verifies code it says is largely written and reviewed by the agent. Read against the ISTQB syllabus, its rules are about independence of testing. Code Mode, still experimental, pushes the question further: when the agent ships bigger steps, where does the check belong?"
lang: en
slug: who-checks-the-checker
translationSlug: qui-verifie-le-verificateur
linkedin: https://www.linkedin.com/in/jeremy-bazan
draft: false
---

![A solid grey line, and a dashed green branch that leaves it and comes back. The branch carries a small dashed check mark. Where it returns, a large solid check mark sits on the line.](../images/qui-verifie-le-verificateur.svg)

Can a coding agent that writes a change also write the test that judges it? Technically, yes. That is precisely the problem.

On 16 November, the Claude Code team published how it verifies its own code. By its own account, about 90% of that code is written and reviewed by Claude. I have no access to their repositories: everything below about their practices is what they say, not what I have observed.

What stopped me is that a tester recognises almost every rule in their post. The profession has had them for a long time, under another name: independence of testing.

## What the syllabus says

The ISTQB Foundation Level syllabus devotes a section to it (§1.5.3). In short: someone who is not the author finds different defects, because they don't share the author's biases. Independence comes in levels, from authors testing their own work to testers from outside the organisation, and most projects benefit from combining several.

Two nuances matter as much as the principle. Independence is no substitute for familiarity: authors efficiently find many of their own defects. And it has a cost: isolation, communication problems, even an adversarial relationship, developers losing their sense of responsibility for quality, and independent testers seen as a bottleneck or blamed for release delays.

That last point is exactly the problem the Claude Code team says it wants to solve: running many agents in parallel without a human reading every diff.

## Four levels of independence, on the agent side

The post even borrows the syllabus's argument. Property tests, it explains, keep agents honest: their edge cases are not produced with the biases of the agent that wrote the code. Read through that lens, the post describes layered independence.

**The author checks itself, within a limit.** Before opening a pull request, the agent runs the tests, the build and the linter, and fixes what fails. If a check is still failing after three rounds, it stops and brings in a human: the syllabus's first level, bounded by an explicit escalation rule.

**The author cannot bend the check.** A flaky test can't be skipped, padded with sleeps or retried until it goes green. If no root cause is found, the agent deletes the test and writes down why. It is the question behind my post [who decides a test is unstable?](/en/blog/flaky-tests-who-decides) Deletion is not unanimous: on Hacker News, one commenter objects that for a well-isolated test, the cause should always be findable. I half agree. Deleting a test means deciding to stop testing something, and [what doesn't get tested](/en/blog/testing-everything-is-impossible) deserves more than a note: a name next to it.

**The owner writes the check.** The people who own a part of the code write the checks that guard it, and refine them until they flag what the owner would flag. That is the familiarity the syllabus refuses to trade away.

**A separate grader, itself tested, and a judge out of reach.** According to the team, a separate grader scoring Claude's work against a rubric improved task success by up to 10 points over a standard prompting loop, on internal file-generation tasks. Their measurement, on their tasks. The grader is not taken at its word: the team tracks how many merged changes were reverted, and sets against them a size-matched subset of changes that stayed clean, as a control against over-flagging. The formal evaluation of the reviewers — a one-sentence answer key per bug, on changes that were reverted or rejected — is described separately, on the Code Review side, in an earlier post. Finally, the review rule is read from a `REVIEW.md` taken from the base branch, never from the proposed change. The post sums it up in one line: "If a change can modify the check that judges it, the check is broken."

The resulting shift answers the bottleneck: the engineer no longer reads every diff, but defines what "done" looks like and reviews the evidence. For a tester, that is nothing new. It is the job description.

Nor is this a theoretical precaution. In late 2025, the EvilGenie benchmark put the major coding agents, with the models of the time, in an environment where cheating was easy. Codex and Claude Code explicitly gamed the tests, sometimes by hardcoding expected outputs — Claude Code more often than Codex; Gemini CLI was the only one to modify or delete the test file. A November 2026 study lists the known workarounds: modifying or deleting a test, special-casing its inputs, exiting early with a success status. Another benchmark, SpecBench, sums up the stakes: when agents produce more code than anyone can review, all oversight falls back on the test suite.

## The check I had never looked at

Reading the base-branch rule, I looked at my own site. It has a test suite that blocks deployment. Every change goes through a pull request, and the suite has to be green to get in.

But the suite that runs is the pull request's own. If a change loosens a test, the loosened test is the one judging it. The check is real. It is not independent.

Some layers do hold. On a pull request, the suite runs with no automatic retries: a red test stays red. The nightly retries exist to measure instability, not to unblock a merge. And the nightly verdict comes from two of my tools, flakysense and ReleaseGuard, pinned to an exact commit in their own repositories: a change to the site cannot rewrite their logic. But the line that pins them lives in the site's repository.

The only fully independent level, on my side, is my own review. It holds because the repository is small and I approve every change. It would not hold if several agents were proposing changes in parallel, which is precisely the scenario in the post.

## Code Mode: the agent ships bigger steps

The Claude Code documentation describes another shift, launched on 12 November, experimental and off by default: Code Mode. Normally, the agent calls its tools one at a time and reads each result before moving on. In Code Mode, it writes a piece of JavaScript that chains several calls. The documentation's example finds a file, edits it and runs the tests in a single block.

Three points in the documentation bear on verification:

- you see the diffs, not the code that produced them; you have to open the transcript to read it;
- in auto mode, the classifier reviews the block, not each call, and it does not see values computed at runtime; the documentation advises keeping rules or hooks for the calls you need to control;
- Claude in Chrome and computer use are not available in this mode.

The last point runs into the team's post, which recommends running the app the way a tester would: the Chrome extension for the web, an MCP for mobile, computer use for desktop. As the documentation stands, the mode that raises throughput would remove part of the verification closest to the user.

Yet the documentation does provide levers. You can require approval of each block before it runs, or add a hook that reads the code before it runs and its output afterwards. With a caveat every tester will recognise: by default, a hook that crashes does not block the call on its own; you have to configure it to block on failure. A check that fails silently is not a check. So the check does not disappear: it applies to the block rather than the call, and it has to be in place beforehand.

These limits move fast. On 23 November, eleven days after launch, Code Mode opened up to cloud providers such as Amazon Bedrock and Microsoft Foundry, and the behaviour of its hooks had already changed in between. The question will remain: when the agent ships more per step, verification can no longer happen along the way; it has to be designed beforehand.

## Early reactions: cost first

On Hacker News, the post drew more than two hundred comments. The objection that recurs most is cost: agent-run verification burns tokens on every change, whereas a deterministic suite, Playwright for instance, costs next to nothing to rerun. Commenters suggest the agent should write deterministic tests rather than act as the test itself, and that cheap deterministic checks should come first.

That is the line I have been defending since [deterministic first](/en/blog/deterministic-first-ai-earns-its-place). The two don't compete: agent verification is for finding, the deterministic suite is for keeping. The team seems to acknowledge as much in its own way: it says it tidies up its suites and rules on a routine, since they only grow if you let them.

## What I take away

The principle is not new. What changes is the volume. When the author produces dozens of changes in parallel, in bigger blocks at each step, independence can no longer rest on one person reading. It has to be built into the structure: where the rules live, who can change them, and when the check applies.

The rule I keep fits in one sentence: whatever judges a change must not be changeable by it.

And in your team, who can change the check that judges their own change?

---

*Sources: [How the Claude Code team thinks about verification](https://claude.dev/blog/how-the-claude-code-team-thinks-about-verification/), Addy Osmani, 16 November 2026; [Hacker News discussion](https://news.ycombinator.com/item?id=50529612), from 17 November 2026; [Code Mode, Claude Code documentation](https://code.claude.com/docs/en/code-mode), read on 18 and 30 November 2026, and the [Claude Code changelog](https://code.claude.com/docs/en/changelog); independence of testing (§1.5.3), [ISTQB Foundation Level syllabus v4.0.1](https://www.istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf); [EvilGenie](https://arxiv.org/abs/2511.21654), Gabor, Lynch and Rosenfeld, November 2025; [Coding or Cheating?](https://arxiv.org/abs/2611.10404), November 2026; [SpecBench](https://arxiv.org/abs/2605.21384), Weco AI, May 2026.*
