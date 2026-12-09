import fs from 'node:fs';
const input=process.argv[2];
if(!input||!fs.existsSync(input)){console.log('첨부 HTML 없음: 번들 팔레트 또는 대표 견본을 사용합니다.');process.exit(0)}
const html=fs.readFileSync(input,'utf8');let data;
for(const match of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)){try{const d=JSON.parse(match[1]);if(d.rows&&d.exploration)data=d}catch{}}
if(!data)throw Error('내장 색 JSON을 찾을 수 없습니다.');
const key=data.exploration.all.lookup['0.030'];
const result=data.runs[key]??data.exploration.all.results[key];
if(result.labels.length!==data.rows.length)throw Error('색과 라벨의 개수가 다릅니다.');
const rows=data.rows.map((r,i)=>({...r,cluster:result.labels[i]}));
const counts=[1,2,3,4,5,6,7,-1].map(id=>rows.filter(r=>r.cluster===id).length);
if(JSON.stringify(counts)!=='[55,39,32,14,12,11,6,150]')throw Error('원본 군집 개수가 예상과 다릅니다.');
fs.writeFileSync('src/colors.json',JSON.stringify(rows));console.log('319색 검증 완료:',counts.join(', '));
