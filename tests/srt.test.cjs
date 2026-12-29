// 在仓库根目录运行 node --test tests/srt.test.cjs，无需第三方依赖。
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const first='00:00:01,000 --> 00:00:02,500';
const second='00:00:03,000 --> 00:00:04,500';
const cases=[
 ['正文箭头',`1\n${first}\n夜晚 → 清晨\n\n2\n${second}\n下一幕`,['夜晚 → 清晨','下一幕']],
 ['单句',`1\n${first}\n夜晚 → 清晨`,['夜晚 → 清晨']],
 ['多行正文和格式标签',`${first}\n<i>开场</i>\nA --> B\n尾声`,['开场\nA --> B\n尾声']],
 ['多处箭头',`${first}\nA → B → C`,['A → B → C']],
 ['数字歌词紧邻箭头',`${first}\n2026\n夜 → 晨`,['2026\n夜 → 晨']],
 ['正文数字变化',`${first}\n1 → 2`,['1 → 2']],
 ['只有一端像时间',`${first}\n00:01 → 清晨\n夜晚 --> 00:02`,['00:01 → 清晨\n夜晚 --> 00:02']],
 ['无序号和空行分隔',`${first}\n前奏\n${second}\n尾声`,['前奏','尾声']],
 ['无序号的纯数字歌词',`${first}\n123\n${second}\n456`,['123','456']],
 ['时间行箭头、定位信息和 BOM', '\uFEFF1\r\n00:00:01.000 → 00:00:02.500 X1:20 X2:60\r\n普通歌词', ['普通歌词']],
 ['短时间戳和紧凑分隔符','00:01.0--->00:02.5\n短句',['短句']],
 ['数字时间行','1\n1 --> 2.5\n数字秒',['数字秒']]
];

for(const file of ['听点-歌词字幕对点器.html','网站版/index.html']){
 const html=fs.readFileSync(path.resolve(__dirname,'..',file),'utf8');
 // 直接测试两个单文件中从时间轴解析到导出的纯函数，跳过浏览器界面。
 const start=html.indexOf('const tailOf='),end=html.indexOf('function practice()',start);
 assert.ok(start>=0&&end>start);
 const api=vm.runInNewContext(html.slice(start,end)+'\n;({parseTimeline,exportData})');
 for(const [name,src,lyrics] of cases)test(file+' · '+name,()=>{
  const cues=api.parseTimeline(src,'sample.srt');
  const expected=lyrics.map((text,i)=>[i?3000:1000,i?4500:2500,text]);
  const fields=rows=>Array.from(rows,r=>[r.start,r.end,r.text]);
  assert.deepEqual(fields(cues),expected);
  const output=api.exportData(cues,'srt');
  assert.deepEqual(fields(api.parseTimeline(output,'again.srt')),expected);
 });
}
