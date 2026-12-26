const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const manifest=JSON.parse(fs.readFileSync("public/manifest.webmanifest","utf8"));
test("Manifest install icons exist with correct PNG dimensions",()=>{
 assert.equal(manifest.display,"standalone");
 for(const icon of manifest.icons){const buf=fs.readFileSync("public"+icon.src);const [x,y]=icon.sizes.split("x").map(Number);assert.equal(buf.readUInt32BE(16),x);assert.equal(buf.readUInt32BE(20),y);}
});
test("SW caches only offline fallback, does not intercept API/POST/cross-origin",async()=>{
 const handlers={},puts=[],deleteKeys=[],cached=new Response("Offline generic page",{headers:{"Content-Type":"text/html"}});
 const scope={URL,Request,Response,self:{location:{origin:"https://example.invalid"},addEventListener:(name,fn)=>handlers[name]=fn,skipWaiting:async()=>{},clients:{claim:async()=>{}}},caches:{open:async()=>({put:async(key)=>puts.push(key)}),keys:async()=>["zoorca-offline-old","other-app"],delete:async(key)=>deleteKeys.push(key),match:async()=>cached},fetch:async(req)=>{if(req.mode==="navigate")throw new Error("Offline");return new Response("offline file",{headers:{"Content-Type":"text/html"}});}};
 // Node Request needs an absolute URL; browser service workers resolve relative URL.
 scope.Request=class extends Request{constructor(url,opts){super(new URL(url,scope.self.location.origin),opts);}};
 vm.runInNewContext(fs.readFileSync("public/sw.js","utf8"),scope);
 let promise;handlers.install({waitUntil:p=>promise=p});await promise;
 assert.deepEqual(puts,["/offline.html"]);
 handlers.activate({waitUntil:p=>promise=p});await promise;
 assert.deepEqual(deleteKeys,["zoorca-offline-old"]);
 function respond(request){let p;handlers.fetch({request,respondWith:v=>p=v});return p;}
 for(const req of [{method:"POST",mode:"navigate",url:"https://example.invalid/checkout"},{method:"GET",mode:"navigate",url:"https://example.invalid/api/private"},{method:"GET",mode:"cors",url:"https://example.invalid/api/orders"},{method:"GET",mode:"navigate",url:"https://other.invalid/order"}])assert.equal(respond(req),undefined);
 assert.equal(await respond({method:"GET",mode:"navigate",url:"https://example.invalid/account"}),cached);
 assert.deepEqual(puts,["/offline.html"]);
});
