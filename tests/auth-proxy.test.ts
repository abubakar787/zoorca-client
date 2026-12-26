import { test } from "node:test";
import assert from "node:assert/strict";
import { forwardAuth } from "../src/lib/auth-proxy";

const site="https://shop.example.invalid", api="https://api.example.invalid";
const config={enabled:true,site,api};
const options={method:"POST",headers:{"Content-Type":"application/json",Origin:site,Cookie:"unrelated=secret; __Secure-better-auth.session_token=test; another=ignored"},body:"{}"};

test("same-origin auth forwards cookies and preserves separate secure Set-Cookie headers", async()=>{
  const headers=new Headers({"Content-Type":"application/json"});
  headers.append("Set-Cookie","__Secure-better-auth.state=state; Path=/; HttpOnly; Secure; SameSite=Lax");
  headers.append("Set-Cookie","__Secure-better-auth.session_token=token; Path=/; HttpOnly; Secure; SameSite=Lax");
  const stub: typeof fetch=async(input, init)=>{
    assert.equal(String(input),api+"/api/auth/sign-in/email");
    assert.equal(new Headers(init?.headers).get("cookie"),"__Secure-better-auth.session_token=test");
    assert.equal(new Headers(init?.headers).get("origin"),site);
    assert.equal(init?.redirect,"manual"); assert.equal(init?.cache,"no-store");
    return new Response(JSON.stringify({success:true}),{headers});
  };
  const r=await forwardAuth(new Request(site+"/api/auth/sign-in/email",options),["sign-in","email"],config,stub);
  assert.equal(r.status,200);
  assert.equal(r.headers.getSetCookie().length,2);
  assert.match(r.headers.get("cache-control")??"",/no-store/);
});
test("Google callback preserves state query and returns the allowed frontend redirect", async()=>{
  const stub: typeof fetch=async(input,init)=>{
    assert.equal(String(input),api+"/api/auth/callback/google?code=synthetic&state=synthetic");
    assert.equal(new Headers(init?.headers).get("cookie"),"__Secure-better-auth.state=test");
    return new Response(null,{status:302,headers:{Location:site+"/account"}});
  };
  const r=await forwardAuth(new Request(site+"/api/auth/callback/google?code=synthetic&state=synthetic",{headers:{Cookie:"__Secure-better-auth.state=test"}}),["callback","google"],config,stub);
  assert.equal(r.status,302); assert.equal(r.headers.get("location"),site+"/account");
});
test("deny cross-site writes, invalid public configuration, unknown paths and oversize uploads before fetching", async()=>{
  const never: typeof fetch=async()=>{assert.fail("unexpected upstream request");};
  const make=(overrides:Record<string,string>={})=>new Request(site+"/api/auth/sign-in/email",{...options,headers:{...options.headers,...overrides}});
  assert.equal((await forwardAuth(make({Origin:"https://other.example.invalid"}),["sign-in","email"],config,never)).status,403);
  assert.equal((await forwardAuth(make(),["..","private"],config,never)).status,404);
  assert.equal((await forwardAuth(make(),["sign-in","email"],{...config,api:"http://localhost:5000"},never)).status,503);
  assert.equal((await forwardAuth(make({"Content-Length":"32769"}),["sign-in","email"],config,never)).status,413);
  assert.equal((await forwardAuth(make(),["sign-in","email"],{...config,enabled:false},never)).status,404);
});
test("reject arbitrary downstream redirect or cross-domain cookies",async()=>{
  const make=()=>new Request(site+"/api/auth/sign-in/social",options);
  const redirect:typeof fetch=async()=>new Response(null,{status:302,headers:{Location:"https://other.example.invalid/"}});
  const domain:typeof fetch=async()=>new Response("{}",{headers:{"Content-Type":"application/json","Set-Cookie":"__Secure-better-auth.state=x; Domain=example.invalid; Secure"}});
  assert.equal((await forwardAuth(make(),["sign-in","social"],config,redirect)).status,502);
  assert.equal((await forwardAuth(make(),["sign-in","social"],config,domain)).status,502);
});
test("never serve upstream HTML on the storefront origin; local OAuth error route is safe",async()=>{
 const html: typeof fetch=async()=>new Response("<html>never exposed</html>",{headers:{"Content-Type":"text/html"}});
 assert.equal((await forwardAuth(new Request(site+"/api/auth/token"),["token"],config,html)).status,502);
 const error=await forwardAuth(new Request(site+"/api/auth/error?error=state_mismatch"),["error"],config,html);
 assert.equal(error.status,302);
 assert.equal(error.headers.get("location"),site+"/login?oauth=error");
});
