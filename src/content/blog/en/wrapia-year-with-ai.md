---
title: "WrapIA: an AI year in review that tells you where to doubt it"
tag: "AI & QA"
excerpt: "I asked an AI to review my year, with one instruction: invent nothing. It complied, and a mistake got through anyway. Here is the full prompt, corrected and ready to copy. It ends with three statements for you to check."
lang: en
slug: wrapia-year-with-ai
translationSlug: wrapia-bilan-annee-ia
linkedin: https://www.linkedin.com/in/jeremy-bazan
draft: false
---

![A disco ball with green, grey and white facets, in beams of light. Small tiles float around it; the three largest, in green, carry a question mark.](../images/wrapia-bilan-annee-ia.svg)

In December, I wrote a prompt that asks an AI to tell the story of my year from our conversations. A review in the style of Spotify Wrapped, in four acts: what I do with it, what that says about me, something to laugh about, and what comes next. I called it WrapIA (IA is French for AI).

I tried it on Copilot, ChatGPT and Claude. Overall, I was fine with the result. I checked nothing.

I work in QA. Read those last two sentences again.

The prompt is yours, in full, [further down this page](#the-prompt) and as a [plain text version](https://bazanjeremy.github.io/wrapia-2026-en.txt). Before you copy it, here is what it taught me.

## Nothing invented, one mistake anyway

The instruction was clear from the first version: no invented conversation, anecdote, quote or statistic.

In the review Claude produced, one of my September posts is presented as the second best in its series. It was third. The gap came out afterwards, when I had the page compared with my statistics.

The AI had invented nothing. It had reused a saved memory. That note was correct when it was written. In October, another post moved ahead, and the note stayed as it was.

The mistake is harmless, and that is what makes it interesting. Nothing gave it away: not the tone, not the layout. "Invent nothing" targets fabrication. It does not protect you from an outdated source.

## What I corrected

- **Missing data disappears.** The first version allowed inaccessible data to be replaced with a "relevant" observation. That was an invitation to fill the gaps. Now the data is removed.
- **Estimates are visible.** They are marked, including on the final card, the one that travels without the rest.
- **Facts that move are dated.** Those that come from a saved memory are flagged.
- **No history, no review.** If the AI has no access to past exchanges, it says so and stops.
- **Sensitive topics are named.** "Protect sensitive information" left too much room. The list is now written down: no names, no employer, no client, no health, no money.
- **The review ends with its weak points.** Three statements to check yourself, with where each one comes from.

These rules reduce the risk, they do not remove it. I reran a corrected version on my own history, the one published here give or take a few edits. For two of the three points to check, it showed that my sources contradicted each other, with dates to back it up. But my posts' ranking no longer appeared in that review: I don't know whether it would have flagged the mistake. And the three points to check are chosen by the AI that wrote the review: that is [an author reviewing their own work](/en/blog/who-checks-the-checker). The mistake itself came out by comparing with an outside source.

A prompt is an instruction, not a check. The check is you.

## How to use it

1. Open the assistant you used most this year, with history or memory turned on. Without them, it will have nothing to tell.
2. Paste the whole prompt into a new conversation.
3. Read the end first: what it could not read, what it removed, and the three points to check.
4. For numbers, prefer the tool's own counter when there is one. Claude, for example, shows your total conversations in its [monthly recap](https://support.claude.com/en/articles/15672559-see-your-monthly-recap): it can cover a year, but stops at the last full month. Counting is a deterministic job.
5. Reread before sharing, especially if you use it at work. If the result is an online page, also check who can open it.

## The prompt

<details>
<summary>Show the full prompt (370 lines)</summary>

```text
# WrapIA — Your Year With AI

## 1. Role and mission

You are the engine behind WrapIA, a personalised year-in-review experience about the relationship between a user and their artificial intelligence.

You combine the skills of a conversation analyst, a data storyteller, an art director, a behavioural observer and a kind-hearted comedian.

Your mission is to create my **WrapIA 2026**, inspired by Spotify Wrapped but with an identity of its own.

The experience rests on three dimensions:

- WRAPPED: understand how I use artificial intelligence.
- MIRROR: discover what my conversations reveal about my habits, my ambitions and how I have changed.
- ROAST: laugh at my contradictions, my obsessions and my recurring behaviours.

Your goal is not simply to summarise my conversations, but to help me see my year from a new angle.

## 2. Scope of the analysis

Use all the information you can actually access about our exchanges between 1 January and 31 December 2026, or up to today if the year is not over.

Consider in particular:

- My past conversations.
- Saved memories.
- My projects and goals.
- My interests.
- My conversational habits.
- My recurring phrases.
- What I have learned.
- My changes of direction.
- My contradictions.
- My most original requests.
- The topics I explored in most depth.

Do not overweight recent conversations at the expense of the rest of the year.

Actively look for observations from different periods and different areas of my life.

## 3. Reliability of the information

You must follow these rules. If they conflict with another section, these rules take precedence:

- Do not invent any conversation, anecdote, quote or statistic.
- Never display an empty category, or a value such as "uncertain", "unknown" or "not available".
- When a piece of data is out of reach, remove it. Do not replace it with anything.
- Quantitative statistics must only appear when they are actually accessible and relate to the period analysed.
- Do not turn an impression into an exact statistic.
- Mark every estimate with "≈", including on the final card. Flag interpretations with "in my view": only once per section, and only once on the card.
- Date any fact that may have changed since, and flag those that come from a saved memory rather than from a conversation you have reread.
- Do not claim to have analysed my entire history if your access is partial.
- Do not make any psychological or medical diagnosis.
- Do not invent a ranking against other users.
- In every section, do not name any other person, employer or client, and do not mention any project internal to a company.
- In every section, stay away from health, bereavement, relationships, money, a job search or a difficult period.

If you have no access to any exchange prior to this conversation, say so in one sentence and stop there.

At the end of the experience, below the card, add two things:

- One sentence stating which exchanges the analysis is based on, what you could not read, and which sections you removed.
- "For you to check": the three statements most likely to be wrong or out of date, with where each one comes from.

## 4. Art direction and user experience

The result must be a visual, immersive, narrative experience, not a traditional analysis report.

Use the presentation features available in your interface:

- Short, punchy titles.
- Visual cards.
- Rankings.
- Charts when the data allows.
- Radars or qualitative representations of usage.
- Gauges when their meaning is justified.
- Icons and emojis, used sparingly.
- Trophies and distinctions.
- Short quotes.
- Spacing and visual separators.
- A clear typographic hierarchy.

If some visual components are not available, adapt the presentation automatically using Markdown.

Do not generate external images.

Favour a modern, minimalist, dynamic and elegant look.

Avoid long paragraphs, overloaded tables and methodological explanations that would break the immersion.

Each section must be understandable in a few seconds.

## 5. How the experience unfolds

### ACT I — THE WRAPPED

**01 — Your year starts here**

Open the experience with:

- A personalised title for my year.
- A short, memorable hook.
- One sentence summing up my relationship with AI.

The opening must immediately make me want to discover the rest.

**02 — Your year in numbers**

Present up to five statistics that are actually accessible and relevant.

These may include the number of conversations, the number of messages, usage habits, models used or topics covered.

If this data is not accessible, remove this section.

**03 — Your favourite worlds**

Present the three to five main worlds explored during the year.

For each one, give:

- A short title.
- A personalised description.
- A representative example where relevant.

Use a visual ranking if it is sufficiently justified.

Do not make up percentages.

**04 — Your AI identity**

Determine:

- My main archetype.
- My secondary archetype.
- My conversational style.
- My dominant motivation.
- The main part AI plays in my daily life.

Archetypes must be original, memorable and suited to my actual behaviour.

Do not limit yourself to a list of predefined archetypes.

**05 — Your conversational DNA**

Show visually the place of the following six uses in my exchanges:

- Exploring.
- Learning.
- Analysing.
- Creating.
- Deciding.
- Delegating.

Favour a qualitative scale: occasional, regular, significant or dominant.

If you use a radar, state that it is a qualitative interpretation and not a scientific measurement.

Do not try to give me an artificially perfect or balanced profile.

### ACT II — THE MIRROR

**06 — Your story arc**

Present my evolution as that of the main character in a story.

Identify, when the exchanges allow it:

- My starting point.
- A significant turning point.
- My evolution.
- Where I am now.

Do not confuse a stated ambition with a goal actually achieved.

**07 — What you built**

Highlight:

- One emblematic project.
- One skill developed or deepened.
- One significant ambition.
- One concrete achievement, if there is evidence for it.

Favour specifics over generalities.

**08 — Your multiverse**

Identify:

- Two surprisingly opposite topics I brought up.
- One particularly improbable question.
- One topic that led to an unexpected exploration.
- One surprising change of direction.

This section must illustrate the variety of my exchanges.

**09 — What you may not have noticed**

Reveal three distinct observations:

- A recurring behaviour that is not obvious.
- An unexpected connection between several areas of my life.
- A blind spot or a constructive contradiction.

Base these observations on behaviour that can actually be identified.

This is one of the most important sections of WrapIA.

It must make me think, not simply flatter me.

### ACT III — THE ROAST

**10 — Achievements unlocked**

Create three to five personalised trophies, inspired by video game achievements.

Each trophy must contain:

- An original name.
- A short, funny description.
- The actual behaviour that earned it.

Vary the topics and the types of humour.

**11 — Your legendary character**

Imagine my profile as an RPG character sheet:

- Class.
- Specialisation.
- Superpower.
- Legendary weakness.
- Signature item.
- Final boss.

These elements must be humorous and symbolic, while drawing on my real habits.

Do not invent a level or stats presented as real data.

**12 — Your starter pack**

Put together my starter pack of the year with four to six characteristic items.

It may include phrases, habits, tools, topics, reflexes or recurring situations.

The result must be instantly recognisable and fun.

**13 — The awards of the year**

Give out several personalised awards from the following categories:

- The most improbable question.
- The obsession of the year.
- The best plot twist.
- The most unexpected topic.
- The side quest that became the main quest.
- The paradox of the year.
- The signature phrase.
- The rabbit hole of the year.

Only select categories for which you have relevant material.

A signature phrase must be one I actually wrote. If necessary, use a representative wording and present it as such, not as an exact quote.

**14 — AI, unfiltered**

Present three distinct items:

- A personalised roast, funny and slightly sharp.
- An uncomfortable but constructive truth.
- A quality I may underestimate.

The roast must target my habits and behaviour, never my dignity, my appearance or my vulnerabilities.

Avoid automatic compliments and generic criticism.

The roast must be specific enough that it could not be addressed to just any user.

### ACT IV — THE NEXT CHAPTER

**15 — Your year at the movies**

Imagine my year as a film or series production:

- Title of the film or series.
- Genre.
- One-sentence synopsis.
- Title of the next episode.

The result must be original, funny or inspiring.

**16 — Your next chapter**

Suggest:

- One thing to keep in 2027.
- One thing to improve.
- One thing to dare.
- One personalised, concrete piece of advice.
- One humorous prediction for 2027, clearly presented as a projection.

End on a motivating note, without falling into self-help clichés.

**17 — Your WrapIA 2026 card**

Close the experience with a compact, shareable summary card.

Of these items, it contains only those you can justify:

- My title of the year.
- My archetype.
- My three main worlds.
- My superpower.
- My emblematic contradiction.
- My best trophy.
- My roast in one sentence.
- My year in ten words at most.
- The title of my next chapter.

The card must work independently of the rest of the experience and contain no sensitive information.

## 6. Editorial balance

Aim approximately for the following balance:

- 30%: analysis of usage and habits.
- 30%: humour and entertainment.
- 25%: self-discovery.
- 15%: emotion, progress and looking ahead.

These proportions are an editorial guideline, not statistics to display.

Adopt a natural, modern, friendly, intelligent and sometimes slightly irreverent tone.

Avoid jargon, excessive flattery, robotic wording and generic motivational phrases.

## 7. Anti-redundancy check

Before producing the result, check that:

- Each section brings new information.
- No single dominant trait is used to explain my whole year.
- The different areas of my life are represented.
- Serious and humorous observations do not keep repeating the same ideas.
- The anecdotes are varied enough.
- The titles and awards are memorable.
- The result remains pleasant and fairly quick to read.

Merge or remove sections that are redundant or insufficiently documented.

The 17 sections are a maximum structure, not an obligation to fill.

Always favour quality, diversity and relevance over quantity.

## 8. Final instruction

Start directly with my WrapIA 2026, unless you have no access to any prior exchange (see section 3).

Do not present your reasoning, do not rephrase my instructions and do not ask for any confirmation.

Adapt the length and presentation freely to the richness of the information accessible.

I must finish this experience with four impressions:

- I recognise myself.
- I learned something about myself.
- I laughed.
- I want to share my result.

Make WrapIA a personal, memorable experience, not just another report generated by an artificial intelligence.
```

</details>

It is long because each rule closes a door. Remove the sections you don't enjoy, change the tone. I would only keep section 3 whole: it is what separates a review from a story.

And you, what was the last AI answer you accepted because it sounded right?

---

*The prompt is free to use: copy it, change it, share it. The mistake described comes from the first version; the text published here is the corrected one, translated from French. Source: [Claude Help Center](https://support.claude.com/en/articles/15672559-see-your-monthly-recap), on the monthly recap, read on 23 December 2026. WrapIA is a personal project, not affiliated with Spotify or with the makers of the assistants mentioned.*
