<p align="center">
  <img src="assets/creator-skills-studio.webp" alt="Creator Skills on a red wool editing board with pinned paper cue cards and thread" width="1000">
</p>

# Creator Skills

Creator Skills gives Claude Code, Codex, and other compatible AI assistants practical ways to work on video. Ask for a sharper hook, a script you can read aloud, a shot list, or a more specific note on color and motion. There are 20 skills. You can start with the one job in front of you.

[Get started](#get-started) · [Browse the skills](#find-the-right-skill) · [Try the same prompt](#try-the-same-prompt) · [Get involved](#get-involved)

**Current pack** [v0.3.0](CHANGELOG.md) · **License** [MIT](LICENSE)

## Get started

A skill is an instruction file that tells your assistant how to approach a particular job. You can [read one here](skills/hook-craft/SKILL.md) before you install anything.

**Using Claude Code?** Run these in Claude Code to add the marketplace and install the pack.

```text
/plugin marketplace add novincode/creator-skills
/plugin install creator@creator-skills
```

**Using Codex or another supported assistant?** Open a terminal in your project. This installs just the hook skill.

```sh
npx skills add novincode/creator-skills --skill hook-craft
```

For manual setup, a full-pack install, or updating an existing copy, see the [installation guide](docs/install.md). Then ask your assistant to use the skill by name and show it the actual video premise, draft, or frame you’re working on.

## Find the right skill

| What you're making | Skills to open |
| --- | --- |
| A video from brief to production | [Creator](skills/creator/SKILL.md) routes a project to the specialists it needs. |
| Ideas, titles, and openings | [Creative ideation](skills/creative-ideation/SKILL.md), [packaging](skills/packaging/SKILL.md), [hook craft](skills/hook-craft/SKILL.md) |
| A story or a script that sounds right aloud | [Story craft](skills/story-craft/SKILL.md), [script writing](skills/script-writing/SKILL.md), [human writing](skills/human-writing/SKILL.md), [comedy writing](skills/comedy-writing/SKILL.md) |
| A look and a plan for what to show | [Art direction](skills/art-direction/SKILL.md), [storyboarding](skills/storyboarding/SKILL.md), [visual prompting](skills/visual-prompting/SKILL.md), [illustration](skills/illustration/SKILL.md) |
| A frame or transition that needs work | [Motion design](skills/motion-design/SKILL.md), [color design](skills/color-design/SKILL.md), [typography](skills/typography/SKILL.md) |
| A voice, a mix, or a moment that needs sound | [Voice direction](skills/voice-direction/SKILL.md), [sound design](skills/sound-design/SKILL.md) |
| A format you can repeat and improve | [Series bible](skills/series-bible/SKILL.md), [content research](skills/content-research/SKILL.md), [prompt engineering](skills/prompt-engineering/SKILL.md) |

The [v0.3.0 notes](CHANGELOG.md#030---2026-11-28) cover the latest production updates, including level-matched voice auditions, motion checks at peak zoom, and sound-design guidance for scoring a short.

## Try the same prompt

Start with **script-writing**. Paste this brief, then run it again with [BrainKit](https://github.com/novincode/brainkit) if you want to compare approaches. Use the same model and read both scripts aloud.

> Write a 20-second video about a designer who keeps adjusting the first frame instead of sharing the work. Open on an action we can show. Give the story one turn. End on an image. Put spoken lines and screen direction on separate lines.

Mark one line that sounds like something you’d say. Circle one shot you could actually make. Send both notes back to the assistant. You can save preferences in a project’s `.creator/` folder by asking the **creator** skill to set up your profile.

### Take a draft one step further

- Give **hook-craft** a title and one sentence about where the video goes. Ask for openings that earn that promise.
- Give **art-direction** one still or describe the setting. Ask for a look you can execute with the materials you have.
- Give **sound-design** a cut with timecodes. Ask which moments need a cue and which can stay quiet.

If you work in a terminal, the pack also ships a [palette checker](skills/color-design/scripts/palette_check.py), [motion timing calculator](skills/motion-design/scripts/motion_calc.py), and [prose checker](skills/human-writing/scripts/slop_check.py).

## Get involved

- **Tell us what happened.** An [issue](https://github.com/novincode/creator-skills/issues/new/choose) is a public thread for a problem or an idea. Tell us which skill you tried, what you asked for, and what you got. You can also look through the [open issues](https://github.com/novincode/creator-skills/issues) and add your experience to one.
- **Send a small edit.** A pull request is how you offer a change for review. A clearer example, a correction, or a careful test all count. See the [contribution guide](CONTRIBUTING.md) for your first pull request.
- **Star the pack if you’d use it again.** Click **Star** at the top of this page. GitHub keeps it in your stars for the next project.

[Sponsor on GitHub](https://github.com/sponsors/novincode) · [Buy me a coffee](https://buymeacoffee.com/codeideal)

Creator Skills was built by [novincode](https://github.com/novincode) with Claude. See the [roadmap](ROADMAP.md), [architecture](docs/architecture.md), and [MIT license](LICENSE).
