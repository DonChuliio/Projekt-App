export async function devicePushState(registration,env=window){
 const nav=env.navigator||{},base={canEnable:false,canTest:false};
 if(!('serviceWorker' in nav)||!env.Notification||!env.PushManager)return {...base,text:'Benachrichtigungen werden von diesem Browser nicht unterstützt.'};
 const ios=/iPad|iPhone|iPod/.test(nav.userAgent||'')||(/Mac/.test(nav.userAgent||'')&&nav.maxTouchPoints>1);
 const standalone=Boolean(nav.standalone||env.matchMedia?.('(display-mode: standalone)').matches);
 if(ios&&!standalone)return {...base,text:'Auf diesem Gerät Dock zuerst zum Home-Bildschirm hinzufügen und dort öffnen.'};
 const permission=env.Notification.permission;
 if(permission==='denied')return {...base,text:'In diesem Browser blockiert. Die Freigabe lässt sich in seinen Einstellungen ändern.'};
 if(permission!=='granted')return {...base,canEnable:true,text:'In diesem Browser noch nicht erlaubt. Aktivieren fragt erst nach deinem Klick um Erlaubnis.'};
 if(!registration?.pushManager)return {...base,text:'Die Einrichtung dieses Browsers ist noch nicht bereit. Bitte erneut öffnen.'};
 try{const subscription=await registration.pushManager.getSubscription();return subscription?{canEnable:true,canTest:true,text:'Für diesen Browser eingerichtet und erlaubt.'}:{canEnable:true,canTest:false,text:'In diesem Browser erlaubt, aber noch nicht eingerichtet. Benachrichtigungen aktivieren.'};}
 catch{return {...base,canEnable:true,text:'Der Status dieses Browsers konnte nicht geprüft werden. Bitte erneut versuchen.'};}
}
