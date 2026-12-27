const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const manifest=JSON.parse(fs.readFileSync("public/manifest.webmanifest","utf8"));
test("Manifest install icons exist with correct PNG dimensions",()=>{
 assert.equal(manifest.display,"standalone");
 for(const icon of manifest.icons){const buf=fs.readFileSync("public"+icon.src);const [x,y]=icon.sizes.split("x").map(Number);assert.equal(buf.readUInt32BE(16),x);assert.equal(buf.readUInt32BE(20),y);}
});
function worker({keys=["zoorca-offline-v12-1","zoorca-offline-old","other-app"],failKeys=false,failDelete=false}={}){
 const handlers={},deleted=[],calls=[];
 const scope={self:{addEventListener:(name,fn)=>handlers[name]=fn,skipWaiting:async()=>calls.push("skip"),clients:{claim:async()=>calls.push("claim")}},
  caches:{keys:async()=>{if(failKeys)throw Error("Storage unavailable");return keys;},delete:async(key)=>{deleted.push(key);if(failDelete)throw Error("Delete failed");return true;},open:async()=>{throw Error("Must not open a cache");},match:async()=>{throw Error("Must not read a cache");}},
  fetch:async()=>{throw Error("Must not intercept network");}};
 vm.runInNewContext(fs.readFileSync("public/sw.js","utf8"),scope);
 const run=async(name)=>{let promise;handlers[name]({waitUntil:p=>promise=p});assert.ok(promise);await promise;};
 return {handlers,deleted,calls,run};
}
test("Online worker installs without network or an offline page",async()=>{
 const w=worker();await w.run("install");assert.deepEqual(w.calls,["skip"]);assert.deepEqual(w.deleted,[]);
});
test("No fetch handler: payment results, account, API and storefront bypass worker",()=>{
 const w=worker();assert.equal(w.handlers.fetch,undefined);assert.deepEqual(Object.keys(w.handlers).sort(),["activate","install"]);
});
test("Activation deletes only retired offline caches then claims existing clients",async()=>{
 const w=worker();await w.run("activate");assert.deepEqual(w.deleted,["zoorca-offline-v12-1","zoorca-offline-old"]);assert.deepEqual(w.calls,["claim"]);
});
test("Cleanup storage error cannot retain old worker by preventing activation",async()=>{
 const w=worker({failKeys:true});await w.run("activate");assert.deepEqual(w.calls,["claim"]);
});
test("Individual cache deletion failures do not prevent claiming clients",async()=>{
 const w=worker({failDelete:true});await w.run("activate");assert.deepEqual(w.deleted,["zoorca-offline-v12-1","zoorca-offline-old"]);assert.deepEqual(w.calls,["claim"]);
});
test("Install UI requests a fresh worker without altering the app manifest",()=>{
 const source=fs.readFileSync("src/components/pwa/install-app.tsx","utf8");
 assert.match(source,/register\("\/sw\.js",\{scope:"\/",updateViaCache:"none"\}\)/);
 assert.match(source,/registration=>registration\.update\(\)/);
});
