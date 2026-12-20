import { UserManager, WebStorageStateStore, Log } from 'oidc-client-ts';
Log.setLevel(Log.NONE);

export async function createSession(config) {
  if (location.protocol !== 'https:' || config.callbackUrl !== location.origin+'/sign-in' || config.logoutUrl !== location.origin+'/') throw Error('Invalid authentication settings');
  for (const key of ['issuer','authDomain']) {
    const u=new URL(config[key]);
    if (u.protocol!=='https:' || u.username || u.password || u.search || u.hash) throw Error('Invalid identity URL');
  }
  const metadata={issuer:config.issuer,authorization_endpoint:config.authDomain+'/oauth2/authorize',token_endpoint:config.authDomain+'/oauth2/token',revocation_endpoint:config.authDomain+'/oauth2/revoke',jwks_uri:config.issuer+'/.well-known/jwks.json'};
  const settings={authority:config.issuer,client_id:config.clientId,redirect_uri:config.callbackUrl,response_type:'code',scope:config.scope,metadata,
    userStore:new WebStorageStateStore({store:sessionStorage}),stateStore:new WebStorageStateStore({store:sessionStorage}),automaticSilentRenew:false,loadUserInfo:false,monitorSession:false,staleStateAgeInSeconds:600};
  const manager=new UserManager(settings);
  const signup=new UserManager({...settings,metadata:{...metadata,authorization_endpoint:config.authDomain+'/signup'}});
  const params=new URLSearchParams(location.search);
  if(location.pathname==='/sign-in' && (params.has('code') || params.has('error'))) {
    const callback=location.href;
    history.replaceState({},'',config.callbackUrl);
    await manager.signinRedirectCallback(callback);
  }
  await manager.clearStaleState();
  let renewal;
  return {
    async getAccessToken(){
      let user=await manager.getUser();
      if(!user)return null;
      if((user.expires_in??0)<30){
        if(!user.refresh_token){await manager.removeUser();return null;}
        if(!renewal) renewal=manager.signinSilent().catch(async()=>{await manager.removeUser();return null;}).finally(()=>{renewal=undefined;});
        user=await renewal;
      }
      return user?.access_token || null;
    },
    signIn:()=>manager.signinRedirect(),
    signUp:()=>signup.signinRedirect(),
    async signOut(){
      // Revocation failure is reported, allowing the user to retry sign-out.
      await manager.revokeTokens(['refresh_token']);
      await manager.removeUser();
      location.assign(config.authDomain+'/logout?'+new URLSearchParams({client_id:config.clientId,logout_uri:config.logoutUrl}));
    }
  };
}
