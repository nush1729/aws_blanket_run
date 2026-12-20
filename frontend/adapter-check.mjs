// All endpoints are intercepted. No Cognito account or real token is used.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const config=JSON.parse(readFileSync('../shared/public-config.example.json'));
config.clientId='test-client';
const browser=await chromium.launch({channel:'chrome'});
const calls=[];
try {
 const page=await browser.newPage({serviceWorkers:'block'});
 await page.route('**/*',async route=>{
  const u=new URL(route.request().url());
  if(u.origin==='https://app.example.invalid'){
   if(u.pathname==='/auth-adapter.js')return route.fulfill({contentType:'text/javascript',body:readFileSync('../cloud-client/dist/auth-adapter.js','utf8')});
   return route.fulfill({contentType:'text/html',body:'<html><title>Adapter test</title></html>'});
  }
  assert.equal(u.origin,'https://login.example.invalid');
  calls.push({path:u.pathname,params:new URLSearchParams(route.request().postData()||u.search)});
  if(u.pathname==='/oauth2/revoke')return route.fulfill({headers:{'Access-Control-Allow-Origin':'*'},json:{}});
  if(u.pathname==='/oauth2/token'){
   const now=Math.floor(Date.now()/1000);
   const token=[{alg:'RS256'}, {iss:config.issuer,sub:'synthetic-subject',aud:config.clientId,iat:now,exp:now+900}].map(x=>Buffer.from(JSON.stringify(x)).toString('base64url')).join('.')+'.synthetic';
   return route.fulfill({headers:{'Access-Control-Allow-Origin':'*'},json:{token_type:'Bearer',access_token:'synthetic-access',id_token:token,refresh_token:'synthetic-refresh',expires_in:900,scope:config.scope}});
  }
  return route.fulfill({headers:{'Access-Control-Allow-Origin':'*'},contentType:'text/html',body:'Synthetic provider'});
 });
 const start=async()=>page.evaluate(async c=>{window.session=await (await import('/auth-adapter.js')).createSession(c)},config);
 await page.goto(config.callbackUrl);await start();
 assert.equal(await page.evaluate(()=>session.getAccessToken()),null);
 await page.evaluate(()=>{void session.signIn()});await page.waitForURL('https://login.example.invalid/oauth2/authorize?**');
 let authorization=new URL(page.url());
 assert.equal(authorization.searchParams.get('code_challenge_method'),'S256');
 assert.equal(authorization.searchParams.get('response_type'),'code');
 const state=authorization.searchParams.get('state');
 await page.goto(config.callbackUrl+'?code=synthetic-code&state='+state);await start();
 assert.equal(await page.evaluate(()=>session.getAccessToken()),'synthetic-access');
 assert.equal(page.url(),config.callbackUrl);
 assert(calls.find(x=>x.path==='/oauth2/token').params.get('code_verifier'));
 await page.evaluate(()=>{
  for(let i=0;i<sessionStorage.length;i++){
   const key=sessionStorage.key(i);
   if(key.startsWith('oidc.user:')){const u=JSON.parse(sessionStorage.getItem(key));u.expires_at=1;sessionStorage.setItem(key,JSON.stringify(u));}
  }
 });
 await start();
 const refreshed=await page.evaluate(()=>Promise.all([session.getAccessToken(),session.getAccessToken()]));
 assert.deepEqual(refreshed,['synthetic-access','synthetic-access']);
 assert.equal(calls.filter(x=>x.path==='/oauth2/token' && x.params.get('grant_type')==='refresh_token').length,1);
 await page.evaluate(()=>{void session.signOut()});await page.waitForURL('https://login.example.invalid/logout?**');
 assert(calls.some(x=>x.path==='/oauth2/revoke'));
 await page.goto(config.callbackUrl);await start();assert.equal(await page.evaluate(()=>session.getAccessToken()),null);
 await page.evaluate(()=>{void session.signUp()});await page.waitForURL('https://login.example.invalid/signup?**');
 assert.equal(new URL(page.url()).searchParams.get('code_challenge_method'),'S256');
 await page.goto(config.callbackUrl+'?code=synthetic&state=unknown');
 const rejected=await page.evaluate(async c=>{try{await(await import('/auth-adapter.js')).createSession(c);return false}catch{return true}},config);
 assert(rejected);assert.equal(page.url(),config.callbackUrl);
 console.log('PASS actual bundled adapter with synthetic provider: login, PKCE parameters, callback, signup, revocation, logout and unmatched state rejection');
} finally{await browser.close()}
