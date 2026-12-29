---
title: "JEPA: how do you test an AI whose answer nobody can read?"
tag: "AI & QA"
excerpt: "A JEPA answers with neither a word nor a picture, only a string of numbers. To judge it, researchers measure its surprise. To a tester, the method raises three questions: whether the test has worn out, what surprises the model, and how the threshold was set."
lang: en
slug: testing-an-unreadable-ai
translationSlug: tester-une-ia-illisible
linkedin: https://www.linkedin.com/in/jeremy-bazan
draft: false
---

![A speech bubble filled with small squares of different shades, without a single word. A magnifying glass held over them makes them bigger, not more readable.](../images/tester-une-ia-illisible.svg)

When a language model answers, I can read the answer. It may be right, wrong or beside the point, but I can read it. That is often how we test it: someone looks.

With a JEPA, there is nothing to read. It produces a string of numbers, and nobody can go through them and say "that's right".

I have never used one. I got there by keeping up with the field, reading how researchers go about evaluating them. A tester will recognise the methods, and the headaches.

## What a JEPA does

JEPA stands for *Joint Embedding Predictive Architecture*. Yann LeCun put the idea forward in 2022. A language model predicts the next word. A JEPA predicts a numerical summary of what is hidden from it: the rest of a video, for instance. I compared the two [in a separate article](/en/blog/jepa-or-llm).

That summary can leave out unpredictable details. To expect a ball to come back down, the model does not have to guess every leaf on the tree behind it. The approach therefore appeals to people who work with cameras, sensors or robots. AMI Labs, the company Yann LeCun co-founded after leaving Meta, is aiming at industry, robotics and healthcare.

A JEPA is not the only AI that handles unreadable numbers: those behind a semantic search are no easier to read. But a search ends in a list of results. Here, nothing comes at the end. You can plug in a system whose output can be observed, such as a classifier, a robot arm or a language model. You are then judging the whole, and when it gets something wrong, you can't tell which part did.

## The oracle: measuring surprise

To judge the model on its own, researchers borrowed an idea from developmental psychology. You show an infant two almost identical scenes, one of which is physically impossible. If the infant looks at that one for longer, the inference is that it was expecting something else.

With a JEPA, a calculation replaces the gaze. The model predicts what comes next, the prediction is compared with what actually happens, and the gap gives its surprise. All that remains is to show it two videos and see which one surprised it more.

The ISTQB syllabus on testing AI-based systems has a name for the difficulty: the test oracle problem. When nothing provides the expected result, how do you decide that an output is correct? It also describes a workaround that looks a lot like the researchers' own, metamorphic testing: if you can't check an output, you check a relation between two outputs. Here it fits on one line. The impossible should surprise more than the possible.

In February 2025, a team at Meta reported that its V-JEPA model picked out the impossible video in 98% of the pairs in a benchmark called IntPhys. With a score like that, a tester starts asking questions.

## Does the test still find anything?

Four months later, Meta released IntPhys 2. The first benchmark was saturated, the authors explain: its scenes are simple, and models such as V-JEPA already score very well on it. The second adds varied settings and moving cameras.

The same V-JEPA goes from 98% to 54%. Tossing a coin gives 50%. Humans, 96%. Across all the videos, no model tested reaches 60%.

Nothing broke in between. The test changed. A suite that always passes ends up teaching you nothing, and so does a benchmark.

## Does the surprise react to the right thing?

A high surprise says the model did not expect what it is seeing. It does not say why.

A November 2026 paper, accepted at a workshop of the NeurIPS conference, put the question to V-JEPA 2. In computer-generated footage, a ball falls towards a platform that is either solid or split by a gap. Then it stops, or it keeps falling.

| | The ball stops | The ball keeps falling |
| --- | --- | --- |
| **Solid platform** | normal | impossible |
| **Platform with a gap** | impossible | normal |

On average, the stop is what surprises the model most, in both settings. Over the gap, it is right. On the solid platform, it is more astonished by the normal scene than by a ball passing straight through. Its surprise follows the trajectory. It does not follow the physics.

The authors then set an alert threshold, tuned on separate scenes. Overall, balanced accuracy, meaning the average of the correct-answer rates on normal scenes and on impossible ones, comes to 53.9%. Slightly better than chance. Setting by setting, the story changes: 80.7% over the gap, 27.1% on the solid platform, where every normal scene triggers an alert.

The average was hiding a whole family of false alarms. In production, that would be the alarm everyone ends up switching off.

The same authors also show that repeating a single frame can surprise the model more than the real video does, and that changing the colour throughout a clip can lower its surprise.

## Who set the threshold, and on what?

The model never says "impossible". It returns a gap. To turn that into a verdict, someone has to choose a scoring rule, how much video to show it first, and a threshold. Those choices belong to the test, not to the model.

They weigh a lot. In the February 2025 study, average surprise is used to compare two videos, and maximum surprise to judge a single one. In IntPhys 2, most models were run about a dozen times with different settings, and the table keeps the best run. The authors say so, and they held back a set of videos that was run only once. That is what I would ask of any team.

In another preprint, posted at the end of October, the authors trained a JEPA on reference traces of a nuclear microreactor running normally, then injected faults: a temperature sensor, heat removal, power oscillations. With the same model, they write, results change markedly with the scoring rule, the reference data and the threshold. They present the exercise as a sanity check, not as a result ready to deploy.

The model did not move. The verdict did. In a test report, those settings deserve as much room as the result.

## What I would write before the first test

If someone handed me an AI like this tomorrow, connected to sensors or cameras, I would start by writing five things. This is a proposal, not a proven method.

- **What should surprise it, and what should not.** An unplugged sensor, yes. A slightly darker image, no. Both lists, before the first run.
- **Crossed cases.** The same ending, normal in one setting and impossible in the other. That crossing is what caught the model out.
- **One result per family of cases.** Never the average alone.
- **A threshold tuned on cases that are not used for scoring**, then frozen.
- **What it is not allowed to miss**, written beforehand, as for [any detection AI](/en/blog/detection-ai-right-to-be-wrong).

## What this does not solve

Surprise flags, it does not explain. Another November paper compared the surprise measured across the whole video with the surprise measured where the anomaly is: the two can disagree, in either direction. A good overall score can therefore be good for the wrong reason.

These results have limits. They mostly cover videos, often computer-generated, and a handful of models: V-JEPA 2.1, released in March 2026, is not in either of the November papers. Several are preprints.

The question goes beyond JEPA. I am used to comparing an output with an expected result. When the output can no longer be read, what is left is to write down, beforehand, what should have come as a surprise.

And you, how do you test a component whose output you can't read?

---

*Sources: [A Path Towards Autonomous Machine Intelligence](https://openreview.net/pdf?id=BZ5a1r-kVsf), Yann LeCun, June 2022; [V-JEPA 2](https://arxiv.org/abs/2506.09985), Meta, June 2025, and [V-JEPA 2.1](https://arxiv.org/abs/2603.14482), March 2026; [Intuitive physics understanding emerges from self-supervised pretraining on natural videos](https://arxiv.org/abs/2502.11831), Garrido et al., February 2025; [IntPhys 2](https://arxiv.org/abs/2506.09849), Bordes et al., June 2025; [When Does Latent Prediction Error Support Physical Surprise Claims in Video World Models?](https://arxiv.org/abs/2611.01815), Hristov, Slavov and Vasilev, November 2026; [Probing Where Surprise Happens](https://arxiv.org/abs/2611.18979), Xu and Cai, November 2026; [GURU](https://arxiv.org/abs/2611.01001), Grosvenor et al., October 2026 (§10.5); test oracles (§4.1.3) and metamorphic testing (§6.1.5), [ISTQB CT-AI syllabus v2.0](https://istqb.org/certifications/certified-tester-ai-testing-ct-ai/), April 2026; [AMI Labs](https://amilabs.xyz/) and [TechCrunch](https://techcrunch.com/2026/03/09/yann-lecuns-ami-labs-raises-1-03-billion-to-build-world-models/), March 2026. Read in December 2026.*
