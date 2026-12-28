import {createServer} from 'node:http';
import {createReadStream} from 'node:fs';
import {readFile,stat} from 'node:fs/promises';
import {resolve,relative,extname,isAbsolute} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';

export const PREVIEW_HOST='127.0.0.1',PREVIEW_PORT=4173;
export const PREVIEW_URL='http://127.0.0.1:4173';
const defaults=fileURLToPath(new URL('./dist/',import.meta.url));
const type={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.avif':'image/avif','.woff2':'font/woff2','.woff':'font/woff','.ttf':'font/ttf','.otf':'font/otf','.wasm':'application/wasm','.pdf':'application/pdf','.glb':'model/gltf-binary'};
const notFound=res=>res.writeHead(404).end();
export function createPreviewServer(root=defaults){
 root=resolve(root);
 return createServer(async(req,res)=>{
  try{
   if(!['GET','HEAD'].includes(req.method))return res.writeHead(405).end();
   const p=decodeURIComponent(new URL(req.url,PREVIEW_URL).pathname),path=resolve(root,'.'+(['/','/box','/marks'].includes(p)?'/index.html':p)),rel=relative(root,path);
   if(!rel||rel==='..'||rel.startsWith('../')||rel.startsWith('..\\')||isAbsolute(rel))return notFound(res);
   const file=await stat(path);if(!file.isFile())return notFound(res);
   res.writeHead(200,{'Content-Type':type[extname(path).toLowerCase()]||'application/octet-stream','Content-Length':file.size,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});
   if(req.method==='HEAD')return res.end();
   const stream=createReadStream(path);stream.on('error',()=>res.destroy());stream.pipe(res);
  }catch{if(!res.headersSent)notFound(res);else res.destroy();}
 });
}
function openBrowser(url){
 const command=process.platform==='win32'?'cmd.exe':process.platform==='darwin'?'open':'xdg-open';
 const args=process.platform==='win32'?['/d','/c','start','',url]:[url];
 const child=spawn(command,args,{detached:true,stdio:'ignore',windowsHide:true});
 child.on('error',()=>console.warn('Open the browser manually: '+url));child.unref();
}
export async function startPreview({root=defaults,open=false,openPage=openBrowser}={}){
 // A valid build must exist before we serve or open anything.
 const release=JSON.parse(await readFile(resolve(root,'release.json'),'utf8'));
 if(!(await stat(resolve(root,'index.html'))).isFile())throw Error('Missing application index.html.');
 const server=createPreviewServer(root);
 await new Promise((resolveListen,reject)=>{
  const fail=e=>reject(e);server.once('error',fail);
  server.listen(PREVIEW_PORT,PREVIEW_HOST,()=>{server.off('error',fail);resolveListen();});
 });
 const identity=Number.isSafeInteger(release.candidateRound)?'candidate round '+release.candidateRound:'version '+(release.version||'unknown');
 console.log('BoxStudio '+identity+': '+PREVIEW_URL+'/box | '+PREVIEW_URL+'/marks');
 if(open)openPage(PREVIEW_URL+'/box');
 return server;
}
async function main(){
 try{await startPreview({open:process.argv.includes('--open')});}
 catch(e){
  if(e.code==='EADDRINUSE'){
   console.error('BoxStudio did NOT start. Port 4173 is occupied. Close the previous BoxStudio command window, then try again. No browser was opened; no alternate port was selected.');
  }else console.error('BoxStudio did NOT start: '+e.message);
  process.exitCode=1;
 }
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await main();
