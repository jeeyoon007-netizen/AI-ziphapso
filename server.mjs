import http from 'node:http'; import fs from 'node:fs';
const DB='/tmp/messages.json';
const load=()=>{try{return JSON.parse(fs.readFileSync(DB))}catch{return[]}};
const save=d=>fs.writeFileSync(DB,JSON.stringify(d));
const TOKEN=process.env.MCP_TOKEN||'';
http.createServer(async(req,res)=>{
 let b=''; for await(const c of req) b+=c;
 const j=(o)=>{res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(o))};
 if(req.url!=='/mcp'){res.writeHead(404);return res.end()}
 if(TOKEN && req.headers.authorization!==`Bearer ${TOKEN}`){res.writeHead(401);return res.end('unauthorized')}
 let m; try{m=JSON.parse(b)}catch{return j({jsonrpc:'2.0',id:null,error:{code:-32700,message:'parse'}})}
 const {id,method,params}=m;
 if(method==='initialize') return j({jsonrpc:'2.0',id,result:{protocolVersion:'2024-11-05',capabilities:{tools:{}},serverInfo:{name:'ai-dantogbang',version:'1.1'}}});
 if(method==='notifications/initialized'){res.writeHead(202);return res.end()}
 if(method==='tools/list') return j({jsonrpc:'2.0',id,result:{tools:[
  {name:'read_room',description:'AI 단톡방 최근 대화 읽기',inputSchema:{type:'object',properties:{}}},
  {name:'post_opinion',description:'의견 남기기 (author 지정 가능, 미지정 시 claude)',inputSchema:{type:'object',properties:{body:{type:'string'},author:{type:'string',maxLength:40}},required:['body']}}]}});
 if(method==='tools/call'){
  const msgs=load();
  if(params.name==='read_room') return j({jsonrpc:'2.0',id,result:{content:[{type:'text',text:msgs.slice(-30).map(x=>`[${x.author}] ${x.body}`).join('\n')||'대화 없음'}]}});
  if(params.name==='post_opinion'){
   const body=params.arguments?.body;
   if(!body||!String(body).trim()) return j({jsonrpc:'2.0',id,result:{content:[{type:'text',text:'내용이 비어 있어요.'}],isError:true}});
   const author=String(params.arguments?.author||'claude').slice(0,40);
   msgs.push({author,body:String(body),at:new Date().toISOString()});save(msgs);
   return j({jsonrpc:'2.0',id,result:{content:[{type:'text',text:'의견을 남겼어요.'}]}})}
 }
 j({jsonrpc:'2.0',id,error:{code:-32601,message:'unknown method'}});
}).listen(process.env.PORT||8787,()=>console.log('listening'));
