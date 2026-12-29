import { devicePushState } from './device-state.js?v=1.122';
// js/push/push.js

// js/push/push.js

import {
    SUPABASE_URL,
    SUPABASE_KEY
} from "../config/supabase.js";

import { getSession, getAccessToken } from "../auth/auth.js";


const VAPID_PUBLIC_KEY =
    "BGK06tFp_McKbIERoqB3Vm-rYyF83BFnKSCqwICBswnZslLXpspVFZYdsWoVZJib4YoAGZ_eFwsODALJ7p_xU44";

let serviceWorkerRegistration = null;
let activationPending=false;


/* =========================================================
   PUSH STARTEN
   ========================================================= */

export async function initPush() {

    initPushButtons();
    const settings=document.querySelector('[data-view="settings"]');
    if(settings)new MutationObserver(()=>{if(!settings.classList.contains('hidden'))updatePermissionStatus();}).observe(settings,{attributes:true,attributeFilter:['class']});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)updatePermissionStatus();});
    await updatePermissionStatus();

    if (!("serviceWorker" in navigator)) {
        updatePushStatus(
            "Service Worker werden nicht unterstützt."
        );
        return;
    }

    if (!("Notification" in window)) {
        updatePushStatus(
            "Benachrichtigungen werden nicht unterstützt."
        );
        return;
    }

    try {

        serviceWorkerRegistration =
            await navigator.serviceWorker.register(
                "/Projekt-App/service-worker.js"
            );

        updatePermissionStatus();

    } catch (error) {

        console.warn("Push Initialisierung fehlgeschlagen:");

        updatePushStatus(
            "Push konnte nicht initialisiert werden."
        );
    }
}


/* =========================================================
   BUTTONS
   ========================================================= */

function initPushButtons() {

    const enableButton =
        document.getElementById(
            "push-enable"
        );

    const testButton =
        document.getElementById(
            "push-test"
        );


    if (enableButton) {

        enableButton.addEventListener(
            "click",
            enablePushNotifications
        );
    }


    if (testButton) {

        testButton.addEventListener(
            "click",
            showTestNotification
        );
    }
}


/* =========================================================
   PUSH AKTIVIEREN
   ========================================================= */

async function enablePushNotifications() {
    if(activationPending)return;
    activationPending=true;
    const controls=[document.getElementById('push-enable'),document.getElementById('push-test')].filter(Boolean);controls.forEach(b=>b.disabled=true);
    try {
        const readiness=await devicePushState(serviceWorkerRegistration);
        if(!readiness.canEnable){updatePushStatus(readiness.text);return;}

        const permission =
            await Notification.requestPermission();


        if (permission !== "granted") {

            updatePermissionStatus();

            return;
        }


        updatePushStatus(
            "Push wird eingerichtet..."
        );


        const registration =
            serviceWorkerRegistration ||
            await navigator.serviceWorker.ready;


        let subscription =
            await registration.pushManager
                .getSubscription();


        if (!subscription) {

            subscription =
                await registration.pushManager.subscribe({
                    userVisibleOnly: true,

                    applicationServerKey:
                        urlBase64ToUint8Array(
                            VAPID_PUBLIC_KEY
                        )
                });
        }


        const data =
            subscription.toJSON();


        if (
            !data.endpoint ||
            !data.keys?.p256dh ||
            !data.keys?.auth
        ) {

            throw new Error(
                "Push Subscription unvollständig."
            );
        }


        await saveSubscriptionToSupabase({
            endpoint:
                data.endpoint,

            p256dh:
                data.keys.p256dh,

            auth:
                data.keys.auth
        });


        await updatePermissionStatus();


    } catch (error) {

        console.warn("Push-Aktivierung fehlgeschlagen:");

        updatePushStatus(
            "Push konnte nicht aktiviert werden."
        );
    } finally {activationPending=false;await updatePermissionStatus();}
}


/* =========================================================
   SUBSCRIPTION SPEICHERN
   ========================================================= */

async function saveSubscriptionToSupabase(subscription) {
    const accessToken = getAccessToken();
    const userId = getSession()?.user?.id;

    if (!accessToken || !userId) {
        throw new Error("Für Push ist eine aktive Anmeldung erforderlich.");
    }

    const response = await fetch(
        `${SUPABASE_URL}/rest/v1/push_subscriptions?on_conflict=endpoint`,
        {
            method: "POST",
            headers: {
                "apikey": SUPABASE_KEY,
                "Authorization": `Bearer ${accessToken}`,
                "Content-Type": "application/json",
                "Prefer": "resolution=merge-duplicates,return=minimal"
            },
            body: JSON.stringify({
                ...subscription,
                user_id: userId
            })
        }
    );

    if (!response.ok) {
        throw new Error(
            "Benachrichtigungen konnten nicht gespeichert werden."
        );
    }
}


/* =========================================================
   TEST-BENACHRICHTIGUNG
   ========================================================= */

async function showTestNotification() {
    const readiness=await devicePushState(serviceWorkerRegistration);
    if(!readiness.canTest){updatePushStatus(readiness.text);return;}

    if (
        Notification.permission !==
        "granted"
    ) {

        updatePushStatus(
            "Benachrichtigungen sind nicht erlaubt."
        );

        return;
    }


    try {

        const registration =
            serviceWorkerRegistration ||
            await navigator.serviceWorker.ready;


        await registration.showNotification(
            "Dock",
            {
                body:
                    "Test-Benachrichtigung erfolgreich."
            }
        );


        updatePushStatus(
            "Test-Benachrichtigung wurde an diesen Browser übergeben."
        );


    } catch (error) {

        console.warn("Test-Push fehlgeschlagen:");

        updatePushStatus(
            "Test-Benachrichtigung fehlgeschlagen."
        );
    }
}


/* =========================================================
   STATUS
   ========================================================= */

async function updatePermissionStatus() {
 const state=await devicePushState(serviceWorkerRegistration);
 updatePushStatus(state.text);
 const enable=document.getElementById('push-enable'),test=document.getElementById('push-test');
 if(enable)enable.disabled=!state.canEnable;
 if(test){test.disabled=!state.canTest;test.title=state.canTest?'Test auf diesem Gerät / Browser':state.text;}
}

function updatePushStatus(text) {

    const status =
        document.getElementById(
            "push-status"
        );


    if (status) {
        status.textContent = "Dieses Gerät / dieser Browser: " + text;
    }
}


/* =========================================================
   VAPID KEY UMWANDELN
   ========================================================= */

function urlBase64ToUint8Array(
    base64String
) {

    const padding =
        "=".repeat(
            (4 - base64String.length % 4) % 4
        );


    const base64 =
        (base64String + padding)
            .replace(/-/g, "+")
            .replace(/_/g, "/");


    const rawData =
        window.atob(base64);


    const outputArray =
        new Uint8Array(
            rawData.length
        );


    for (
        let i = 0;
        i < rawData.length;
        i++
    ) {

        outputArray[i] =
            rawData.charCodeAt(i);
    }


    return outputArray;
}
