---
title: "JEPA or LLM: two AIs that don't predict the same thing"
tag: "AI & QA"
excerpt: "We talk about AI as if there were only one, the kind that writes. JEPA predicts what happens next in a scene. Both explained with a glass at the edge of a table."
lang: en
slug: jepa-or-llm
translationSlug: jepa-ou-llm
linkedin: https://www.linkedin.com/in/jeremy-bazan
draft: false
---

![A glass tilting at the edge of a table. On the left, a bubble holds lines of text. On the right, another bubble holds a grid of small squares.](../images/jepa-ou-llm.svg)

When people say "AI", they nearly always mean the same thing: ChatGPT, Claude, Copilot. You ask a question, it writes an answer.

There are others. One of them keeps coming up, billed as the rival: JEPA. The name doesn't help, and most explanations assume you already know it.

I use LLMs in my work. I have never used a JEPA. Here is what I understood, with a glass and a table.

## A glass at the edge of a table

Picture a glass sitting at the edge of a table. Someone nudges it with a finger. You already know what is about to happen.

You didn't look for the sentence that describes the fall. Nor did you work out where every shard would land. You anticipated what matters: it will fall, and probably break.

Keep that scene in mind. Both AIs start from it, and do different things with it.

## The LLM predicts the next word

LLM stands for *Large Language Model*. It is the engine behind the assistants that write.

During training, it reads an enormous amount of text, with one exercise repeated endlessly: guess the next piece of a word. Give it "The glass slides off the table and…" and it will suggest "falls".

That is the most likely continuation given what it has read, and here it is right. It never needed to see a glass fall. By chaining these predictions, it drafts an email, sums up a document or writes code.

## JEPA predicts what happens next

JEPA stands for *Joint Embedding Predictive Architecture*. The approach is championed by Yann LeCun, a Turing Award winner and former chief AI scientist at Meta.

Its best-known versions don't learn by reading, but by watching images or videos. The exercise changes too: part of what they are watching is hidden, and they have to guess what is missing. When what is missing is the end of the video, they predict what happens next.

What matters is the form of the answer. JEPA doesn't redraw the hidden image. It predicts a summary of it, written in numbers: that is the *embedding* in its name. If you could translate it, it would say something like "object falling, soon on the floor". Not the position of every shard, nor the reflection on the tiles.

That is deliberate. Those details can't be predicted, and trying to guess them would waste the model's effort. It keeps what can be foreseen and leaves the rest.

This is why it is called "non-generative": it produces neither text nor images. But it is an AI all right, just as much as the other one.

## Side by side

| | LLM | JEPA |
| --- | --- | --- |
| **Learns mostly from** | text | images, videos |
| **Predicts** | the next word | a summary of what is missing |
| **Answers with** | a sentence | a string of numbers |
| **Is used to** | write, sum up, code | recognise, anticipate |

The table simplifies. Many LLMs accept images too, and JEPA is a way of learning, not a product you open in your browser.

## Rivals, really?

The rivalry comes from a genuine debate. For Yann LeCun, LLMs are very useful, but making them bigger will not lead to human-level intelligence: they lack a model of the world, and so the ability to foresee the consequences of their actions.

Not everyone draws the line so sharply. In 2022, researchers trained a GPT-style model to predict moves in Othello, without giving it the rules. Inside, they found a representation of the board. A board game is not the real world, but predicting what comes next can teach more than what comes next.

The debate is about where research is heading. In use, the two meet different needs. And nothing forces you to choose.

## The eyes and the voice

**A JEPA can act as the eyes of an LLM.** In 2025, Meta connected V-JEPA 2, its model trained on videos, to a language model. The first watches, the second answers questions about what is happening on screen. Among models of a similar size, the authors report the best results of the time on five benchmarks out of seven.

**A JEPA can also move closer to language.** With VL-JEPA, published in late 2025, the model watches a video and predicts the meaning of the answer, not its words. A small module turns it into a sentence, only when one is needed.

For our glass, it would go like this: JEPA sees the fall coming, the LLM warns you in a clear sentence. Neither replaces the other.

## What remains to be proven

LLMs are already in our tools. JEPA is still mostly a research topic.

After some sixty extra hours of robot videos, V-JEPA 2 has driven robot arms in two labs where it had not been trained. It managed to pick up and put down a cup in 80% of attempts, a box in 65%, with ten attempts per object in each lab. To do so, it was shown a picture of each stage: the object gripped, then close to its destination, then put down. That is encouraging, and a long way from a robot you would trust with the dishes. The authors themselves point out that the camera's position matters, and that errors pile up when the model has to look further ahead.

These figures come from the team that built the model. Other researchers have in fact tested it on a fall, in a paper released in November 2026. In computer-generated footage, a ball falls towards a solid platform. On average, what V-JEPA 2 had predicted is closer to a ball passing straight through than to a ball stopping on it.

As for human-level AI, Yann LeCun, who has since left Meta to co-found his own company, said in January 2026 that it would not arrive in the next year or two. Major breakthroughs, in his view, have to happen first.

## What it changes for a tester

With an LLM, I can read the answer and compare it with what I expected. With a JEPA on its own, there is nothing to read. I wrote a separate article on that question: [how to test an AI whose answer nobody can read](/en/blog/testing-an-unreadable-ai).

Even before testing, one question already sorts things out: what do I expect as output? A sentence, or an anticipation of what is about to happen? If someone shows me "an AI" and can't say, that is where I would start.

What about you: when someone says "AI", do you think of anything other than an assistant that writes?

---

*Starting point: [JEPA vs LLM](https://fenxi.fr/blog/jepa-vs-llm-predictive-ai-vs-generative-ai/), Nolwen Brosson, Fenxi, April 2026. Sources: [I-JEPA](https://arxiv.org/abs/2301.08243), Assran et al., January 2023; [V-JEPA 2](https://arxiv.org/abs/2506.09985), Meta, June 2025 (§3.1, §4.2, §4.3, §6 and §7); [VL-JEPA](https://arxiv.org/abs/2512.10942), Chen et al., December 2025; [When Does Latent Prediction Error Support Physical Surprise Claims in Video World Models?](https://arxiv.org/abs/2611.01815), Hristov, Slavov and Vasilev, November 2026; [Emergent World Representations](https://arxiv.org/abs/2210.13382), Li et al., October 2022; [Yann LeCun's new venture is a contrarian bet against large language models](https://www.technologyreview.com/2026/01/22/1131661/yann-lecuns-new-venture-ami-labs/), MIT Technology Review, January 2026. The glass is an illustration, not an experiment.*
