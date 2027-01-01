// Every word the page says, in Chinese and English. Plain statements, no metaphors.
export const TX = {
  zh: {
    tag: ['Human\u2060–\u2060AI Musicking 文献库', '研究人和 AI 怎样一起学音乐、做音乐'],
    over: '全景', all: '全部文献', allS: '文献', time: '时间线', list: '列表', about: '关于', topics: '按主题看', play: '播放音乐', solo: '听这件乐器', stop: '停止', fetch: '正在载入音乐', noMusic: '音乐没有载入，请再点一次。', snd: '声音', lang: 'Switch to English', langs: 'EN',
    hint: '指到哪件乐器，五线谱就显示它的文献；点一下可以走近看', hintT: '左右滑动画面，点乐器或架子看文献',
    n: n => `${n} 篇`, readN: (n, r) => r ? `${n} 篇，读过 ${r} 篇` : `${n} 篇`, back: '返回', staff: n => `五线谱上的 ${n} 篇`, rest: n => `另外 ${n} 篇`, only: (l, n) => `只看“${l}”，共 ${n} 篇`, showAll: '显示全部', nothing: l => `这一类里没有“${l}”的文献。`,
    open: '打开原文', openB: '查看这本书', read: '已读', unread: '标为已读', star: '收藏', starred: '已收藏', cite: '复制引用', bib: '复制 BibTeX', copied: '已复制',
    f: { n: '参与者', len: '时长', tech: '用到的技术', lv: '音乐水平', age: '年龄' }, src: '',
    echo: '相关文献', peers: '同一类的其他文献', my: '我的笔记', myP: '读的时候想到什么，写在这里', savA: '只有你自己能看到，换一台设备也在。', savB: '只保存在这个浏览器里。', own: '本站作者的论文', nonote: '还没有介绍。', prev: '上一篇', next: '下一篇', close: '关闭', and: '等', more: n => ` 等 ${n} 人`, etc: ' 等',
    timeP: '每一行是一类文献，从左到右是年份。大音符是重点文献，下面的小圆点是其他文献。颜色表示主题，实心表示读过。',
    q: '搜标题、作者、会议、介绍', secs: '全部分类', st: { '': '不限状态', unread: '没读过', read: '读过', star: '收藏的', note: '写了笔记的' }, feat: '只看重点文献', exp: '导出 .bib', add: '添加文献', sug: '推荐文献', none: '没有符合条件的文献。', clear: '清空筛选', saved: '已保存', fail: '没有保存成功，请稍后再试。',
    a: { t: '标题', a: '作者（用逗号分开）', y: '年份', v: '会议或期刊', u: '链接', s: '分类', n: '一句话介绍（可以不写）', ok: '添加', no: '取消', del: '删除这篇', undo: '恢复原来的内容', sure: '再点一次确认', edit: '修改', edt: '修改文献', save: '保存', th: '主题（可以不选）', here: '在这里添加文献', hereS: '推荐一篇文献', stage: '加到五线谱上', dup: '这篇已经在库里了', bt: '粘贴 BibTeX，下面会自动填好（可以一次贴多条）',
      many: (n, d) => `认出 ${n} 条${d ? `，其中 ${d} 条库里已经有了，会跳过` : ''}。它们会放进同一个分类，之后可以逐篇修改。`, one: '已经自动填好，检查一下再提交。', bad: '没认出来。请从 @ 开始，粘贴完整的一条。', done: n => `添加了 ${n} 篇` },
    g: { intro: '填好后点“提交推荐”。站主看过、觉得合适，才会加进来。', note: '一句话介绍或推荐理由（可以不写）', send: '提交推荐', sent: '已提交，等站主审核', mine: '我推荐过的', wait: '等待审核', ok: '已加入', nok: '没有采用', back: '撤回', unsure: '不确定，由站主来选', ro: '你现在只有查看权限，不能在这里提交。填好后把内容复制下来，发给站主就行。', issue: '填好后点“去 GitHub 提交”，会打开一个已经写好内容的页面，再点那里的绿色按钮就行（需要 GitHub 账号）。站主看过、觉得合适，才会加进来。', open: '去 GitHub 提交', long: '内容比较长，已经替你复制好，在打开的页面里粘贴就行', alone: '没有 GitHub 账号，可以点“复制这条推荐”，再发给站主。', all: '看看已经提交的推荐', owner: '给站主：合适的话，加上 approved 标签，就会自动加进页面。加标签之前可以先改上面的内容。', copy: '复制这条推荐', head: '推荐一篇文献给 FretRoom' },
    r: { nav: '待审核', title: '待审核的推荐', none: '现在没有待审核的推荐。', how: '别人推荐的文献会先放在这里。你点“通过”以后，它才会出现在库里。', from: n => `${n} 推荐`, some: '一位访问者', into: '建议分类：', topic: '主题：', why: '介绍或理由：', yes: '通过，加进来', fix: '修改后再加', pick: '选好分类再加', no: '不采用', dup: '库里已经有这一篇：', done: n => `处理过的 ${n} 篇`, ok: '已通过', nok: '没有采用', again: '重新审核', only: '只有站主可以审核推荐。', in: '已加进来', out: '已标为不采用' },
    load: p => `正在载入 ${p}%`, err: '3D 场景没能打开，先用列表看。'
  },
  en: {
    tag: ['A literature hub for Human\u2060–\u2060AI Musicking', 'How people and AI learn and make music together'],
    over: 'Room', all: 'All papers', allS: 'Papers', time: 'Timeline', list: 'List', about: 'About', topics: 'By topic', play: 'Play music', solo: 'Hear this one', stop: 'Stop', fetch: 'Loading the music', noMusic: 'The music did not load. Please try again.', snd: 'Sound', lang: '切换到中文', langs: '中',
    hint: 'Point at an instrument to see its papers on the staff. Click to go closer.', hintT: 'Swipe to look around. Tap an instrument or a shelf.',
    n: n => `${n} ${n === 1 ? 'paper' : 'papers'}`, readN: (n, r) => `${n} ${n === 1 ? 'paper' : 'papers'}${r ? `, ${r} read` : ''}`, back: 'Back', staff: n => `${n} on the staff`, rest: n => `${n} more`, only: (l, n) => `Only “${l}”: ${n}`, showAll: 'Show all', nothing: l => `No papers on “${l}” in this group.`,
    open: 'Open the paper', openB: 'Find this book', read: 'Read', unread: 'Mark as read', star: 'Star', starred: 'Starred', cite: 'Copy citation', bib: 'Copy BibTeX', copied: 'Copied',
    f: { n: 'People', len: 'Length', tech: 'Technology', lv: 'Music level', age: 'Age' }, src: '',
    echo: 'Related papers', peers: 'Others in this group', my: 'My notes', myP: 'Anything that comes to mind while reading', savA: 'Only you can see this, on any device.', savB: 'Kept in this browser only.', own: 'By the author of this site', nonote: 'No summary yet.', prev: 'Previous', next: 'Next', close: 'Close', and: 'et al.', more: (n, k) => `, and ${n - k} more`, etc: ', et al.',
    timeP: 'Each row is one group of papers, and time runs from left to right. Large notes are the selected papers; small dots are the others. Colour shows the topic, and a filled note has been read.',
    q: 'Search title, author, venue, summary', secs: 'All groups', st: { '': 'Any status', unread: 'Unread', read: 'Read', star: 'Starred', note: 'With my notes' }, feat: 'Selected papers only', exp: 'Export .bib', add: 'Add a paper', sug: 'Suggest a paper', none: 'Nothing matches.', clear: 'Clear filters', saved: 'Saved', fail: 'That did not save. Please try again later.',
    a: { t: 'Title', a: 'Authors, separated by commas', y: 'Year', v: 'Conference or journal', u: 'Link', s: 'Group', n: 'One-sentence summary (optional)', ok: 'Add', no: 'Cancel', del: 'Delete this paper', undo: 'Undo my changes', sure: 'Click again to confirm', edit: 'Edit', edt: 'Edit paper', save: 'Save', th: 'Topics (optional)', here: 'Add a paper here', hereS: 'Suggest a paper', stage: 'Put it on the staff', dup: 'This paper is already here', bt: 'Paste BibTeX to fill in the fields below (several entries at once are fine)',
      many: (n, d) => `Found ${n} entries${d ? `; ${d} already here will be skipped` : ''}. They go into one group, and each can be edited later.`, one: 'Filled in. Check it before you submit.', bad: 'Not recognised. Paste a whole entry, starting from @.', done: n => `Added ${n}` },
    g: { intro: 'Fill this in and choose “Send suggestion”. The owner reads it first, and it joins the library once approved.', note: 'One-sentence summary or reason (optional)', send: 'Send suggestion', sent: 'Sent. The owner will look at it.', mine: 'My suggestions', wait: 'Waiting for review', ok: 'Added', nok: 'Not added', back: 'Withdraw', unsure: 'Not sure, the owner can choose', ro: 'You can only view this page, so nothing can be submitted here. Fill in the form, copy the text and send it to the owner.', issue: 'Fill this in and choose “Continue on GitHub”. A page opens with everything already written; press the green button there (you need a GitHub account). The owner reads it first, and it joins the library once approved.', open: 'Continue on GitHub', long: 'That is a long list, so it has been copied. Paste it into the page that opens.', alone: 'No GitHub account? Choose “Copy this suggestion” and send it to the owner.', all: 'See what others have suggested', owner: 'For the owner: add the label approved and this joins the page by itself. You can edit the text above first.', copy: 'Copy this suggestion', head: 'A paper suggestion for FretRoom' },
    r: { nav: 'To review', title: 'Suggestions to review', none: 'Nothing is waiting for review.', how: 'Papers that other people suggest wait here. They join the library only after you approve them.', from: n => `Suggested by ${n}`, some: 'a visitor', into: 'Suggested group: ', topic: 'Topics: ', why: 'Summary or reason: ', yes: 'Approve and add', fix: 'Edit, then add', pick: 'Choose a group, then add', no: 'Decline', dup: 'Already in the library: ', done: n => `${n} handled`, ok: 'Approved', nok: 'Declined', again: 'Review again', only: 'Only the owner can review suggestions.', in: 'Added to the library', out: 'Declined' },
    load: p => `Loading ${p}%`, err: 'The 3D scene did not open. Here is the list instead.'
  }
};

// The About page. d: counts and blocks worked out by the page; r: who is looking.
export function about(lang, d, r) {
  const owner = r === 'owner' || r === 'local';
  return lang === 'zh' ? `
  <p>FretRoom 是一个可以走进去看的文献库，收集的论文都和一件事有关：技术，尤其是 AI，怎样和人一起学音乐、做音乐、演奏音乐。房间里的乐器和架子各对应一类文献，点一下就能看到。</p>
  <h3>主题：Human–AI Musicking</h3>
  <p>Musicking 出自音乐学者 Christopher Small 1998 年的同名著作。他认为音乐是人们一起参与的活动，演奏、排练、聆听、跳舞都算。2023 年，${d.link('vear23', 'Vear、Benford 等人')}提出 Human-AI Musicking 框架，把 AI 也算作参与者；2025 年 ${d.link('miles25', 'Miles 等人')}继续使用这个说法。</p>
  <p>这个说法还比较新，所以这里的四个主题各对应一个更经典的理论。</p>
  ${d.topics}
  <h3>三个区域</h3>
  <p>左边的唱片架放<b>理论</b>，${d.why} 篇。右边的工具架放<b>方法</b>，${d.how} 篇。中间的十二件乐器放<b>系统</b>，${d.what} 篇，每件乐器代表一类研究。</p>
  <h3>五线谱怎么看</h3>
  <p>幕布上的五线谱一次只显示一件乐器，指到哪件就换成哪件；走近一件乐器，也能在它旁边看到。每个音符是一篇重点文献，从左到右按年份排，空心是还没读，实心是读过。</p>
  <p>点“播放音乐”，乐器会陆续加入并开始演奏，五线谱跟着演奏主旋律的那件乐器换，正在响的音符会变成金色。没放到五线谱上的文献，在左边的清单和“全部文献”里都能找到。</p>
  <h3>音乐</h3>
  <p>播放的是帕赫贝尔的《D 大调卡农》，17 世纪末的作品，这里重新编给房间里的十二件乐器：吉他先起头，其他乐器一个个跟进来。五线谱上写的，就是每件乐器在曲子里的旋律。打开任何一件乐器，点“听这件乐器”可以单独听它。</p>
  <p>声音来自真实乐器的录音：<a href="https://github.com/sgossner/VSCO-2-CE" target="_blank" rel="noopener">VSCO 2 CE</a>、<a href="https://github.com/sgossner/VCSL" target="_blank" rel="noopener">VCSL</a>、<a href="https://github.com/sfzinstruments/virtuosity_drums" target="_blank" rel="noopener">Virtuosity Drums</a> 和 <a href="https://github.com/freepats/spanish-classical-guitar" target="_blank" rel="noopener">FreePats 西班牙古典吉他</a>（CC0），<a href="https://github.com/sfzinstruments/SalamanderGrandPiano" target="_blank" rel="noopener">Salamander Grand Piano</a>（Alexander Holm，CC BY 3.0），Karoryfer 的电吉他（取自 <a href="https://github.com/nbrosowsky/tonejs-instruments" target="_blank" rel="noopener">tonejs-instruments</a>，CC BY 3.0），<a href="https://github.com/peastman/sso" target="_blank" rel="noopener">Sonatina Symphonic Orchestra</a> 的合唱（Mattias Westlund，CC Sampling Plus 1.0）。古筝声部用的是和它很像的越南筝。只有“AI 作曲”的键盘声是合成的。</p>
  <h3>文献从哪里来</h3>
  <p>一共 ${d.total} 篇，每篇都有作者、年份、出处、链接和一句中英文介绍。优先选 CHI、UIST、DIS、C&amp;C、IUI、NIME、TOCHI 和 IJHCS，再补上 NeurIPS、ISMIR、ACM MM、IEEE 的论文和几本经典著作。</p>
  <h3>${owner ? '添加和审核' : '推荐文献'}</h3>
  <p>${owner ? '你可以在任何一类清单的底部添加文献，贴上 BibTeX 会自动填好。别人只能推荐，推荐会先进“待审核”，你点了“通过”才会加进来。对方需要有 Contributor 权限才能直接在页面里提交；只有查看权限的人，可以把推荐内容复制下来发给你。' : `想推荐一篇文献，可以点任何一类清单底部的“推荐一篇文献”。填好后会打开 GitHub，点一下就能提交（需要 GitHub 账号）。站主看过、觉得合适，才会加进来。`}</p>
  <h3>使用时请注意</h3>
  <p>介绍主要根据摘要写成，没有逐篇读全文。其中 10 篇查不到公开摘要，介绍写得比较简单。引用之前请看原文。</p>
  <p>书目信息和摘要主要查自 OpenAlex、PubMed 和 SciSpace。三维模型和唱片封面是为这个页面做的。</p>` : `
  <p>FretRoom is a literature hub you can walk into. Every paper here relates to one question: how people and technology, AI above all, learn, make and perform music together. Each instrument and shelf in the room stands for one group of papers. Click it to see them.</p>
  <h3>The theme: Human–AI Musicking</h3>
  <p>Musicking comes from a 1998 book of that name by the music scholar Christopher Small. He argued that music is something people do together, so playing, rehearsing, listening and dancing all count. In 2023 ${d.link('vear23', 'Vear, Benford and colleagues')} proposed a Human-AI Musicking framework that treats AI as one of those taking part, and in 2025 ${d.link('miles25', 'Miles and colleagues')} took the term further.</p>
  <p>The term is still young, so each of the four topics here is matched with an older, well-known theory.</p>
  ${d.topics}
  <h3>Three areas</h3>
  <p>The record shelf on the left holds <b>theory</b> (${d.why}). The tool shelf on the right holds <b>methods</b> (${d.how}). The twelve instruments in the middle hold <b>systems</b> (${d.what}), one group of studies for each instrument.</p>
  <h3>Reading the staff</h3>
  <p>The staff on the curtain shows one instrument at a time: point at an instrument and its notes appear. Go closer and you find them beside it. Each note is one selected paper, placed by year from left to right. Open notes are unread, filled notes have been read.</p>
  <p>Choose “Play music” and the instruments join in one after another. The staff follows the instrument that has the tune, and the note that is sounding turns gold. Papers that are not on a staff are in the list on the left and under “All papers”.</p>
  <h3>The music</h3>
  <p>It is Pachelbel's Canon in D, written in the late 17th century and arranged here for the twelve stations: the guitar starts alone and the others join one by one. Each staff shows the melody its instrument plays in the piece. Open an instrument and choose “Hear this one” to listen to it alone.</p>
  <p>The sounds are recordings of real instruments: <a href="https://github.com/sgossner/VSCO-2-CE" target="_blank" rel="noopener">VSCO 2 CE</a>, <a href="https://github.com/sgossner/VCSL" target="_blank" rel="noopener">VCSL</a>, <a href="https://github.com/sfzinstruments/virtuosity_drums" target="_blank" rel="noopener">Virtuosity Drums</a> and the <a href="https://github.com/freepats/spanish-classical-guitar" target="_blank" rel="noopener">FreePats Spanish classical guitar</a> (CC0); <a href="https://github.com/sfzinstruments/SalamanderGrandPiano" target="_blank" rel="noopener">Salamander Grand Piano</a> by Alexander Holm (CC BY 3.0); Karoryfer's electric guitar from <a href="https://github.com/nbrosowsky/tonejs-instruments" target="_blank" rel="noopener">tonejs-instruments</a> (CC BY 3.0); and the chorus of <a href="https://github.com/peastman/sso" target="_blank" rel="noopener">Sonatina Symphonic Orchestra</a> by Mattias Westlund (CC Sampling Plus 1.0). The guzheng part is played on a Vietnamese đàn tranh, a close relative. Only the keyboard of the composing station is synthesised.</p>
  <h3>Where the papers come from</h3>
  <p>${d.total} works, each with authors, year, venue, link and a one-sentence summary in Chinese and English. CHI, UIST, DIS, C&amp;C, IUI, NIME, TOCHI and IJHCS came first, followed by NeurIPS, ISMIR, ACM MM, IEEE and a few classic books.</p>
  <h3>${owner ? 'Adding and reviewing' : 'Suggesting papers'}</h3>
  <p>${owner ? 'You can add a paper at the foot of any list; pasted BibTeX fills in the form. Other people can only suggest. Their suggestions wait under “To review” and join the library when you approve them. They need Contributor access to submit inside the page; people who can only view can copy the text and send it to you.' : `To suggest a paper, use “Suggest a paper” at the foot of any list. It opens GitHub with everything filled in, and one click sends it (you need a GitHub account). The owner reads it first, and it joins the library once approved.`}</p>
  <h3>Please note</h3>
  <p>The summaries are based mainly on abstracts; the full texts were not read one by one. For 10 papers no public abstract was found, so their summaries are brief. Please read the paper before citing it.</p>
  <p>Bibliographic details and abstracts were looked up mainly in OpenAlex, PubMed and SciSpace. The 3D models and record covers were made for this page.</p>`;
}
