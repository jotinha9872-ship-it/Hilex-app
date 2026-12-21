// Servidor do Hilex: entrega o app e repassa o assistente para a Groq (a chave fica só aqui).
const http=require('http'),fs=require('fs'),path=require('path'),E=process.env;
const URL_IA=E.IA_URL||'https://api.groq.com/openai/v1/chat/completions';
const MODELO=E.IA_MODEL||'openai/gpt-oss-120b';
const uso=new Map();setInterval(()=>uso.clear(),3600e3).unref();
function send(res,s,b,t='application/json; charset=utf-8'){res.writeHead(s,{'Content-Type':t,'Cache-Control':'no-store'});res.end(b)}
const json=(res,s,o)=>send(res,s,JSON.stringify(o));
http.createServer(async(req,res)=>{
 const u=req.url.split('?')[0];
 const EST={'/manifest.webmanifest':'application/manifest+json','/sw.js':'text/javascript','/icon-192.png':'image/png','/icon-512.png':'image/png'};
 if(EST[u])return send(res,200,fs.readFileSync(path.join(__dirname,u.slice(1))),EST[u]);
 if(u==='/privacidade')return send(res,200,fs.readFileSync(path.join(__dirname,'privacidade.html'),'utf8').replace('{{CONTATO}}',String(E.CONTATO||'').replace(/[<>&]/g,'')),'text/html; charset=utf-8');
 if(u==='/.well-known/assetlinks.json')return send(res,200,E.ASSETLINKS||'[]');
 if(u==='/'&&req.method==='GET')return send(res,200,fs.readFileSync(path.join(__dirname,'index.html')),'text/html; charset=utf-8');
 if(u!=='/api/ia')return json(res,404,{});
 if(req.method==='GET')return json(res,200,{ok:!!E.GROQ_API_KEY});
 const ip=String(req.headers['x-forwarded-for']||req.socket.remoteAddress).split(',').pop().trim();
 uso.set(ip,(uso.get(ip)||0)+1);
 if(uso.get(ip)>40)return json(res,429,{erro:'limite'});
 try{
  const partes=[];let n=0;
  for await(const c of req){n+=c.length;if(n>40000)return json(res,413,{});partes.push(c)}
  const {messages,tools}=JSON.parse(Buffer.concat(partes));
  const r=await fetch(URL_IA,{method:'POST',signal:AbortSignal.timeout(30000),
   headers:{'Content-Type':'application/json',Authorization:'Bearer '+E.GROQ_API_KEY},
   body:JSON.stringify({model:MODELO,messages,tools,max_completion_tokens:1200})});
  if(!r.ok){console.error('IA',r.status);return json(res,r.status===429?429:502,{})}
  json(res,200,(await r.json()).choices[0].message);
 }catch(e){console.error(e.message);json(res,502,{})}
}).listen(E.PORT||3000,()=>console.log('Hilex no ar'));
