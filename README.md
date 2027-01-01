# FretRoom

**https://xinshu.info/FretRoom/**

A literature hub for Human–AI Musicking, shown as a 3D music room. Each instrument and shelf holds one group of papers on how people and technology, AI above all, learn, make and perform music together. Every paper has a link and a one-sentence summary in Chinese and English.

一个用 3D 音乐房间做成的文献库，主题是 Human–AI Musicking：人和 AI 怎样一起学音乐、做音乐、演奏音乐。每件乐器和每个架子对应一类文献，每篇都有链接和一句中英文介绍。

## Suggest a paper · 推荐文献

Open any group on the page and choose “Suggest a paper” at the foot of the list. It opens an issue here with everything filled in.

在页面里打开任何一类，点清单底部的“推荐一篇文献”，会在这里打开一个写好内容的 issue，提交就行。

## For the owner · 给站主

- **Approve 通过**：给 issue 加上 `approved` 标签。几分钟后文献会出现在页面上，issue 会自动关闭。加标签之前可以先改 issue 里的内容。
- **Decline 不采用**：直接关闭 issue。
- **Add your own 自己添加**：同样用“推荐一篇文献”，提交之后给它加上 `approved` 标签。
- **Remove 删除**：在 `added.json` 里删掉那一条。

## Files

| File | What it holds |
|---|---|
| `works.json` | the papers that came with the page |
| `added.json` | papers approved later |
| `frame.json` | areas, groups, topics and the melody of each instrument |
| `words.js` | every word of the interface, in Chinese and English |
| `app.js`, `store.js`, `library.js`, `style.css` | the page |
| `scene.js`, `motion.js`, `sound.js` | the 3D room, the playing animation, the player |
| `canon.mp3`, `solo-*.mp3`, `notes.mp3`, `music.json` | the music: the whole piece, each instrument by itself, single notes, and a list of what is played when |
| `model.glb.gz`, `stage.json`, `rig.json`, `*.webp`, `env.png` | the 3D model, its movable parts and its baked light |

It is a static page with no build step. To run it locally: `python3 -m http.server`, then open `http://localhost:8000`.

The summaries are based mainly on abstracts, looked up in OpenAlex, PubMed and SciSpace. Please read a paper before citing it. 3D rendering uses [three.js](https://threejs.org) (MIT, in `vendor/`).

## Music · 音乐

Johann Pachelbel, Canon in D (late 17th century, public domain), arranged for the twelve instruments of this room and made from recordings of real instruments:

- [VSCO 2 CE](https://github.com/sgossner/VSCO-2-CE), [VCSL](https://github.com/sgossner/VCSL), [Virtuosity Drums](https://github.com/sfzinstruments/virtuosity_drums) and the [FreePats Spanish classical guitar](https://github.com/freepats/spanish-classical-guitar), all [CC0](https://creativecommons.org/publicdomain/zero/1.0/)
- [Salamander Grand Piano](https://github.com/sfzinstruments/SalamanderGrandPiano) by Alexander Holm, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- the electric guitar by Karoryfer in [tonejs-instruments](https://github.com/nbrosowsky/tonejs-instruments), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- the chorus of [Sonatina Symphonic Orchestra](https://github.com/peastman/sso) by Mattias Westlund, [CC Sampling Plus 1.0](https://creativecommons.org/licenses/sampling+/1.0/)

乐曲是帕赫贝尔的《D 大调卡农》（17 世纪末，已经没有版权限制），为房间里的十二件乐器重新编过。
