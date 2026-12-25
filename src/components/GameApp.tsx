import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useIAP, getAvailablePurchases, type Purchase } from 'expo-iap';
import {
  ActivityIndicator, Alert, AppState, BackHandler, Linking, Modal, Pressable,
  Image, ImageBackground, ScrollView, StyleSheet, Text, View, type ImageSourcePropType
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ScreenOrientation from 'expo-screen-orientation';
import { useGameStore } from '../store/useGameStore';
import { COLORS, CONTENT_VERSION, ENABLE_GUEST_CLOUD_SAVE, ENABLE_PLAY_BILLING, RELEASE_CHANNEL } from '../lib/config';
import { ARTWORK } from '../assets/artwork';
import { FACILITIES, SECTORS, getSectorUnlockStatus } from '../data/facilities';
import { PLANNED_COUNTRY_CAMPAIGNS, getCountryCampaign } from '../data/countries';
import { FACILITY_PRODUCTION } from '../data/production';
import { ProductionFloorScene } from './ProductionFloorScene';
import { FLOOR_UPGRADES, RD_UPGRADES } from '../data/upgrades';
import { ENGINEERS } from '../data/engineers';
import { EQUIPMENT } from '../data/equipment';
import { ENGINEER_GACHA_RATES, EQUIPMENT_GACHA_RATES, withPatentDropBonus, type GachaTier } from '../engine/gacha';
import { SHOP_OFFERS } from '../data/shop';
import { AD_FREE_DAILY_REWARD_LIMIT, adFreeRewardsRemaining, mergeTrustedMonetizationState, PLAY_PRODUCT_IDS } from '../engine/monetization';
import { checkGooglePlayBillingReady, verifyGooglePlayPurchase } from '../lib/adapters/billing';
import { DAILY_TASKS } from '../data/tasks';
import { PATENT_NODES, PRESTIGE_THRESHOLD, PROCESS_NODES } from '../data/prestige';
import { tapHaptic, successHaptic } from '../lib/adapters/haptics';
import { exportSave, importSave, persistSave } from '../lib/adapters/storage';
import { batchPayout, incomePerMinute, productionSpeedMultiplier, researchCost, stationProgressFraction, upgradeCost } from '../engine/economy';
import { compact, peso, pluralize } from '../engine/format';
import { rankForLevel, xpForNextLevel } from '../engine/progression';
import { engineerMasteryCost, engineerPower } from '../engine/mastery';
import { MAX_SAVE_PROGRESSION_LEVEL } from '../engine/safeNumbers';
import { dailyLoginReward } from '../engine/rewards';
import { batchCapacity, boardsPerBatch } from '../engine/prestige';
import { gameAudio } from '../lib/adapters/audio';
import {
  createGuestCloudSession, deleteGuestCloudAccount, fetchGuestCloudSave, getStoredCloudSession, uploadGuestCloudSave,
  type CloudSaveSnapshot, type CloudSessionInfo, CloudSaveApiError
} from '../lib/adapters/cloud';
import { migrateImportedSave } from '../lib/validation/migrations';
import { validateSave } from '../lib/validation/saveSchema';
import type { GameState, TabId, UpgradeGroup } from '../types/game';

const C = COLORS;
const S = StyleSheet.create({
  root:{flex:1,backgroundColor:C.canvas}, shell:{flex:1,width:'100%',maxWidth:650,alignSelf:'center'},
  header:{paddingHorizontal:14,paddingTop:7,paddingBottom:8,gap:8}, row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8},
  pill:{backgroundColor:'#fff',borderWidth:1,borderColor:C.line,borderRadius:13,paddingHorizontal:10,paddingVertical:8,flexDirection:'row',alignItems:'center',gap:5},
  pillText:{fontSize:12,fontWeight:'900',color:C.ink,fontVariant:['tabular-nums']}, icon:{width:36,height:36,alignItems:'center',justifyContent:'center',backgroundColor:'#fff',borderWidth:1,borderColor:C.line,borderRadius:12},
  card:{backgroundColor:'#fff',borderWidth:1,borderColor:C.line,borderRadius:16,padding:12,gap:8},
  title:{fontSize:17,fontWeight:'900',color:C.ink}, label:{fontSize:12,fontWeight:'900',color:C.ink}, sub:{fontSize:10,color:C.muted,lineHeight:15},
  tiny:{fontSize:9,color:C.muted,fontWeight:'700'}, eyebrow:{fontSize:9,color:C.muted,fontWeight:'900',letterSpacing:1},
  good:{fontSize:11,color:C.greenDeep,fontWeight:'900'}, blue:{fontSize:11,color:C.blue,fontWeight:'900'},
  btn:{backgroundColor:C.blue,paddingHorizontal:12,paddingVertical:10,borderRadius:11,alignItems:'center',justifyContent:'center'},
  btnGreen:{backgroundColor:C.green}, btnSoft:{backgroundColor:C.paleBlue}, btnDisabled:{backgroundColor:'#E9EEF4'},
  btnText:{color:'#fff',fontWeight:'900',fontSize:10}, btnSoftText:{color:C.blue,fontWeight:'900',fontSize:10},
  track:{height:7,backgroundColor:'#E2EAF3',borderRadius:8,overflow:'hidden'}, fill:{height:7,backgroundColor:C.blue,borderRadius:8},
  segment:{flexDirection:'row',backgroundColor:'#E6EDF5',borderRadius:11,padding:3,gap:3},
  seg:{flex:1,paddingVertical:8,alignItems:'center',borderRadius:9}, segActive:{backgroundColor:'#fff'},
  segText:{fontSize:9,color:C.muted,fontWeight:'900'}, segTextActive:{color:C.blue},
  content:{padding:13,paddingBottom:18,gap:10}, dock:{flexDirection:'row',marginHorizontal:12,marginBottom:5,backgroundColor:'#fff',borderWidth:1,borderColor:C.line,borderRadius:18,padding:5,gap:3,elevation:3},
  tab:{flex:1,alignItems:'center',paddingVertical:7,borderRadius:12,gap:2}, tabActive:{backgroundColor:C.paleBlue}, tabIcon:{fontSize:16}, tabText:{fontSize:8,fontWeight:'900',color:C.muted},
  scene:{backgroundColor:'#E6F0F6',borderWidth:1,borderColor:'#CCDAE7',borderRadius:16,padding:12,gap:10},
  station:{width:'48%',minHeight:78,backgroundColor:'#fff',borderWidth:1,borderColor:C.line,borderRadius:12,padding:10,justifyContent:'space-between'},
  grid:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',gap:8},
  smallCard:{width:'31.5%',backgroundColor:'#fff',borderWidth:1,borderColor:C.line,borderRadius:12,padding:9,gap:6},
  modalBg:{flex:1,backgroundColor:'rgba(15,34,60,.35)',justifyContent:'flex-end'},
  modal:{maxHeight:'88%',backgroundColor:C.canvas,borderTopLeftRadius:22,borderTopRightRadius:22,padding:16,gap:11},
  separator:{height:1,backgroundColor:C.line}
});
const TUTORIAL_STEPS = [
  { title: 'Start your electronics workshop', eyebrow: 'YOUR FIRST GARAGE BENCH', body: 'Your first market is the Philippines. Build its electronics industry one step at a time, from a small repair bench toward PCB production, RF and communications, embedded systems, and semiconductor fabrication.', tip: 'Only the Philippines is playable in this build. Future countries will start with their own fresh factory progression.' },
  { title: 'Keep the production line moving', eyebrow: 'FLOOR · PRODUCTION', body: 'Credits and batch progress grow automatically while the game runs. Tap a production station on the Floor for an immediate progress boost. When the batch reaches capacity, it dispatches and awards Credits, inspected boards, and career XP.', tip: 'Production speed, batch capacity, and batch payout can be improved through Floor upgrades and R&D.' },
  { title: 'Expand your facilities', eyebrow: 'FACILITIES · INDUSTRIAL SECTORS', body: 'Spend Credits to unlock more facilities and move through the industrial sectors in order. Select an unlocked facility to make it your active production site. Later sectors require the earlier-sector unlocks.', tip: 'Each country keeps its own facilities, Credits, upgrades, R&D, Patent Tree, and Tape-Out progression.' },
  { title: 'Build your engineering team', eyebrow: 'TEAM · ENGINEERS & EQUIPMENT', body: 'Use Gems for engineer hires and equipment crates. Assign engineers to Lead, Diagnostics, Supply, and QA roles. Collected equipment contributes its passive boost automatically.', tip: 'Duplicate engineers improve their star rank up to five stars; further duplicates become Wildcard Shards for engineer mastery.' },
  { title: 'Research, collect rewards, and protect your save', eyebrow: 'R&D · TASKS · SETTINGS', body: 'Use R&D upgrades and the Patent Tree to strengthen your workshop. Tape-Out resets the active country’s factory progress in exchange for Patent Credits while keeping your player-wide career and collection. Tasks and daily login rewards are available from the top-right Tasks button.', tip: 'This internal build saves locally. Open Settings to export a JSON backup and return here through How to Play. Cloud Save, rewarded ads, and checkout are not enabled.' }
] as const;
const TABS: {id:TabId;label:string;artwork:ImageSourcePropType}[]=[
  {id:'shop',label:'SHOP',artwork:ARTWORK.ui.navShop},
  {id:'facilities',label:'FACILITIES',artwork:ARTWORK.ui.navFacilities},
  {id:'floor',label:'FLOOR',artwork:ARTWORK.ui.navFloor},
  {id:'rd',label:'R&D',artwork:ARTWORK.ui.navRd},
  {id:'team',label:'TEAM',artwork:ARTWORK.ui.navTeam}
];
function Btn({title,onPress,kind='blue',disabled=false,icon}:{title:string;onPress:()=>void;kind?:'blue'|'green'|'soft';disabled?:boolean;icon?:ImageSourcePropType}){
  const haptics=useGameStore(s=>s.game.settings.haptics);
  return <Pressable disabled={disabled} onPress={()=>{gameAudio.play('ui_tap');void tapHaptic(haptics);onPress();}} style={({pressed})=>[S.btn,kind==='green'&&S.btnGreen,kind==='soft'&&S.btnSoft,disabled&&S.btnDisabled,pressed&&!disabled&&{opacity:.82}]}>
    <View style={{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:6}}>{icon&&<Image source={icon} style={{width:22,height:22}} resizeMode="contain"/>}<Text style={kind==='soft'?S.btnSoftText:S.btnText}>{title}</Text></View>
  </Pressable>;
}
function Card({children,style}:{children:React.ReactNode;style?:any}){return <View style={[S.card,style]}>{children}</View>;}
function Meter({value,max,color=C.blue}:{value:number;max:number;color?:string}){return <View style={S.track}><View style={[S.fill,{width:`${Math.min(100,Math.max(0,max?100*value/max:0))}%`,backgroundColor:color}]}/></View>;}
function Segments({items,value,onChange}:{items:string[];value:string;onChange:(v:string)=>void}){return <View style={S.segment}>{items.map(x=><Pressable key={x} onPress={()=>{gameAudio.play('ui_tab');onChange(x);}} style={[S.seg,value===x&&S.segActive]}><Text style={[S.segText,value===x&&S.segTextActive]}>{x}</Text></Pressable>)}</View>;}

export function GameApp(){
  const game=useGameStore(s=>s.game), hydrated=useGameStore(s=>s.hydrated), offline=useGameStore(s=>s.offlineCredits), offlineElapsedMs=useGameStore(s=>s.offlineElapsedMs), loadError=useGameStore(s=>s.loadError);
  const [tab,setTab]=useState<TabId>('floor'),[modal,setModal]=useState<string|null>(null);
  const [tutorialStep,setTutorialStep]=useState(0);
  const [group,setGroup]=useState<UpgradeGroup>('FACILITY'),[sector,setSector]=useState(1),[selectedFacilityId,setSelectedFacilityId]=useState('garage-bench');
  const [teamMode,setTeamMode]=useState('ENGINEERS'),[category,setCategory]=useState('Bench');
  const [hireTier,setHireTier]=useState<GachaTier>('basic'),[crateTier,setCrateTier]=useState<GachaTier>('basic');
  const [reveal,setReveal]=useState(''),[notice,setNotice]=useState('');
  const [appActive,setAppActive]=useState(AppState.currentState==='active');
  const previousLevel=useRef(1),previousDispatches=useRef<number|null>(null),previousModal=useRef<string|null>(null),stationCooldownUntil=useRef(0);
  const income=useMemo(()=>incomePerMinute(game),[game]);
  const hasNoAdsEntitlement=game.ownedPerks.includes('no-forced-ads');
  const noAdsClaimsRemaining=adFreeRewardsRemaining(game.dailyAdFreeClaims);
  const canClaimAdFreeReward=hasNoAdsEntitlement&&noAdsClaimsRemaining>0;
  const rewardPolicyLabel=hasNoAdsEntitlement
    ? noAdsClaimsRemaining>0
      ? `NO ADS ACTIVE · ${noAdsClaimsRemaining}/${AD_FREE_DAILY_REWARD_LIMIT} SHARED INSTANT CLAIMS LEFT TODAY`
      : 'NO ADS ACTIVE · DAILY CLAIMS USED · RESETS AT MIDNIGHT'
    : 'REWARDED ADS UNAVAILABLE · NO SIMULATED ADS ARE SHOWN';
  const active=FACILITIES.find(f=>f.id===game.activeFacilityId)||FACILITIES[0];
  const activeCountry=getCountryCampaign(game.activeCountryId);
  const taskProgress=(id:string)=>id==='dispatch'?game.dailyDispatches:id==='inspect'?game.dailyBoardsInspected:id==='play'?Math.floor(game.dailyPlaySeconds/60):id==='upgrade'?game.dailyUpgradeCount:id==='research'?game.dailyResearchCount:game.dailyCollectionCount;
  const claimableCount=DAILY_TASKS.filter(task=>taskProgress(task.id)>=task.target&&!game.tasksClaimed.includes(task.id)).length+
    (!game.lastDailyClaimAt||new Date(game.lastDailyClaimAt).toDateString()!==new Date().toDateString()?1:0);
  const pageTitle=tab==='floor'?active.name:tab==='facilities'?'FACILITIES':tab==='rd'?'R&D':tab==='team'?'MY TEAM':'SHOP';
  const notify=useCallback((message:string)=>{setNotice(message);setTimeout(()=>setNotice(''),2200);},[]);
  const [incomingPurchase,setIncomingPurchase]=useState<Purchase|null>(null);
  const [iapBusy,setIapBusy]=useState(false),[iapRestoreBusy,setIapRestoreBusy]=useState(false);
  const [iapReconnectBusy,setIapReconnectBusy]=useState(false);
  const [iapBillingReady,setIapBillingReady]=useState(false),[iapStatus,setIapStatus]=useState('Connecting to Google Play…');
  const processedPurchaseTokens=useRef(new Set<string>());
  const initialRestoreStarted=useRef(false);
  const {
    connected:iapConnected,products:iapProducts,fetchProducts:iapFetchProducts,
    requestPurchase:iapRequestPurchase,finishTransaction:iapFinishTransaction,reconnect:iapReconnect,
  }=useIAP({
    onPurchaseSuccess:(purchase)=>setIncomingPurchase(purchase),
    onPurchaseError:(error)=>{setIapBusy(false);notify(error.message||'Google Play purchase was cancelled or failed.');},
    onError:(error)=>notify(error.message||'Google Play billing is unavailable.'),
  });

  const retryPlayStoreConnection=useCallback(async()=>{
    if(iapConnected||iapReconnectBusy)return;
    setIapReconnectBusy(true);
    setIapStatus('Reconnecting to Google Play…');
    try{
      const connected=await iapReconnect();
      if(connected){
        notify('Google Play Store reconnected. Checking products and server verification…');
      }else{
        setIapStatus('Google Play Store is still unavailable. Check Play Store and try again.');
        notify('Google Play could not reconnect. No purchase was started.');
      }
    }catch(error){
      setIapStatus('Google Play Store is unavailable.');
      notify(error instanceof Error?error.message:'Google Play could not reconnect. No purchase was started.');
    }finally{
      setIapReconnectBusy(false);
    }
  },[iapConnected,iapReconnect,iapReconnectBusy,notify]);

  const restorePlayPurchases=useCallback(async(announce=true)=>{
    if(!iapConnected||!iapBillingReady){if(announce)notify('Google Play purchases are not ready on this build.');return;}
    setIapRestoreBusy(true);
    try{
      const purchases=await getAvailablePurchases();
      const verifiedPerks:string[]=[];
      const toAcknowledge:Purchase[]=[];
      for(const purchase of purchases){
        const supported=Object.values(PLAY_PRODUCT_IDS).includes(purchase.productId as typeof PLAY_PRODUCT_IDS[keyof typeof PLAY_PRODUCT_IDS]);
        if(purchase.store!=='google'||!supported)continue;
        const verification=await verifyGooglePlayPurchase(purchase);
        if(!verification.verified)continue;
        verifiedPerks.push(...verification.entitlements);
        const isAcknowledged = 'isAcknowledgedAndroid' in purchase && purchase.isAcknowledgedAndroid === true;
        if(!isAcknowledged)toAcknowledge.push(purchase);
      }
      if(verifiedPerks.length>0){
        await useGameStore.getState().applyVerifiedEntitlements(verifiedPerks);
      }
      for(const purchase of toAcknowledge){
        await iapFinishTransaction({purchase,isConsumable:false});
      }
      setIapStatus('Google Play ownership checked. Verified products are active.');
      if(announce)notify(verifiedPerks.length>0?'Verified purchases restored.':'No active purchases were found for this Google Play account.');
    }catch(error){
      if(announce)notify(error instanceof Error?error.message:'Purchase restoration could not be verified.');
    }finally{
      setIapRestoreBusy(false);
    }
  },[iapConnected,iapBillingReady,iapFinishTransaction,notify]);

  const startStorePurchase=(productId:string)=>{
    if(!ENABLE_PLAY_BILLING||!iapConnected||!iapBillingReady||iapBusy||iapRestoreBusy)return;
    setIapBusy(true);
    void iapRequestPurchase({
      request:{google:{skus:[productId]}},
      type:'in-app',
    }).catch(()=>{
      setIapBusy(false);
      notify('Google Play could not start this purchase. No entitlement was granted.');
    });
  };

  useEffect(()=>{
    if(!ENABLE_PLAY_BILLING){setIapStatus('Google Play Billing is disabled in this build.');return;}
    if(!iapConnected){setIapBillingReady(false);setIapStatus('Google Play Store is not connected.');return;}
    let active=true;
    setIapStatus('Checking store products and server verification…');
    void Promise.all([
      iapFetchProducts({skus:Object.values(PLAY_PRODUCT_IDS),type:'in-app'}),
      checkGooglePlayBillingReady(),
    ]).then(([,ready])=>{
      if(!active)return;
      setIapBillingReady(ready);
      setIapStatus(ready?'Google Play billing is ready.':'Play products or server verification are not configured.');
    }).catch(()=>{
      if(!active)return;
      setIapBillingReady(false);
      setIapStatus('Google Play billing could not be initialized.');
    });
    return()=>{active=false;};
  },[iapConnected,iapFetchProducts]);

  useEffect(()=>{
    if(!iapConnected||!iapBillingReady||initialRestoreStarted.current)return;
    initialRestoreStarted.current=true;
    void restorePlayPurchases(false);
  },[iapConnected,iapBillingReady,restorePlayPurchases]);

  useEffect(()=>{
    if(!incomingPurchase||!iapConnected)return;
    const purchaseToken=incomingPurchase.purchaseToken||'';
    if(!purchaseToken){setIapBusy(false);setIncomingPurchase(null);notify('Google Play did not return a purchase token.');return;}
    const lockKey=incomingPurchase.productId+':'+purchaseToken;
    if(processedPurchaseTokens.current.has(lockKey))return;
    processedPurchaseTokens.current.add(lockKey);
    let active=true,entitlementSaved=false;
    setIapBusy(true);
    void (async()=>{
      try{
        const verification=await verifyGooglePlayPurchase(incomingPurchase);
        if(!verification.verified){
          notify(verification.purchaseState==='pending'
            ? 'Payment is pending in Google Play. No item has been granted yet.'
            : 'Google Play has not confirmed this purchase. No item has been granted.');
          return;
        }
        await useGameStore.getState().applyVerifiedEntitlements(verification.entitlements);
        entitlementSaved=true;
        const isAcknowledged = 'isAcknowledgedAndroid' in incomingPurchase && incomingPurchase.isAcknowledgedAndroid === true;
        if(!isAcknowledged){
          await iapFinishTransaction({purchase:incomingPurchase,isConsumable:false});
        }
        if(active)notify('Purchase verified and activated.');
      }catch(error){
        if(active)notify(entitlementSaved
          ? 'Purchase verified and saved. Google Play transaction completion needs retry.'
          : error instanceof Error?error.message:'Purchase verification failed. No entitlement was granted.');
      }finally{
        processedPurchaseTokens.current.delete(lockKey);
        if(active){setIapBusy(false);setIncomingPurchase(null);}
      }
    })();
    return()=>{active=false;};
  },[incomingPurchase,iapConnected,iapFinishTransaction,notify]);
  const revealPull=(name:string,kind:'engineer'|'equipment')=>{
    gameAudio.play('gacha_open');
    const engineer=ENGINEERS.find(item=>name.startsWith(item.name));
    const equipment=EQUIPMENT.find(item=>name.startsWith(item.name));
    const rarity=kind==='engineer'?(engineer?.rarity||'Common'):
      (equipment?(equipment.boost>.26?'Legendary':equipment.boost>.20?'Epic':equipment.boost>.10?'Rare':'Common'):'Common');
    setReveal(name);
    setModal('reveal');
    setTimeout(()=>{gameAudio.play(('gacha_reveal_'+rarity.toLowerCase()) as any);void successHaptic(useGameStore.getState().game.settings.haptics);},560);
  };

  useEffect(()=>{void useGameStore.getState().init();void ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(()=>{});},[]);
  useEffect(()=>{if(!hydrated||loadError)return;gameAudio.initialize();gameAudio.updateSettings(game.settings);gameAudio.setAppActive(true);return()=>gameAudio.setAppActive(false);},[hydrated,loadError]);
  useEffect(()=>{gameAudio.updateSettings(game.settings);},[game.settings.music,game.settings.sounds,game.settings.mute]);
  useEffect(()=>{if(!hydrated||loadError)return;const timer=setInterval(()=>{void useGameStore.getState().checkpoint().catch(()=>{});},15000);return()=>clearInterval(timer);},[hydrated,loadError]);
  useEffect(()=>{if(!hydrated||loadError)return;const timer=setInterval(()=>useGameStore.getState().tick(1),1000);return()=>clearInterval(timer);},[hydrated,loadError]);
  useEffect(()=>{const sub=AppState.addEventListener('change',state=>{const active=state==='active';setAppActive(active);gameAudio.setAppActive(active);if(active)useGameStore.getState().resumeFromBackground();else void useGameStore.getState().checkpoint();});return()=>sub.remove();},[]);
  useEffect(()=>{if(hydrated&&offline>0)setModal('offline');},[hydrated,offline]);
  useEffect(()=>{if(hydrated&&!loadError&&game.lastSeenContentVersion!==CONTENT_VERSION&&offline<=0&&!modal)setModal('whatsnew');},[hydrated,loadError,game.lastSeenContentVersion,offline,modal]);
  useEffect(()=>{if(hydrated&&game.careerLevel>previousLevel.current){void successHaptic(game.settings.haptics);gameAudio.play('level_up');}previousLevel.current=game.careerLevel;},[game.careerLevel,game.settings.haptics,hydrated]);
  useEffect(()=>{if(!hydrated)return;if(previousDispatches.current===null){previousDispatches.current=game.totalDispatches;return;}if(game.totalDispatches>previousDispatches.current){gameAudio.play('batch_dispatch');void successHaptic(game.settings.haptics);previousDispatches.current=game.totalDispatches;}},[game.totalDispatches,hydrated]);
  useEffect(()=>{if(modal&&!previousModal.current)gameAudio.play('ui_modal_open');else if(!modal&&previousModal.current)gameAudio.play('ui_modal_close');previousModal.current=modal;},[modal]);
  useEffect(()=>{const sub=BackHandler.addEventListener('hardwareBackPress',()=>{if(modal){setModal(null);return true;}if(tab!=='floor'){setTab('floor');return true;}Alert.alert('Exit Bench to Fab?','Progress is saved automatically.',[{text:'Stay',style:'cancel'},{text:'Exit',style:'destructive',onPress:()=>void persistSave(useGameStore.getState().game)}]);return true;});return()=>sub.remove();},[modal,tab]);

  const reward=(kind:'income'|'speed'|'gem'|'engineer'|'equipment'|'offline')=>{
    if(!hasNoAdsEntitlement){
      notify('Rewarded ads are not configured. No ad was shown and no reward was granted.');
      return;
    }
    const result=useGameStore.getState().claimAdFreeReward(kind);
    if(!result){
      notify(kind==='offline'
        ? 'No offline credits are available to double.'
        : 'Your five shared No Ads claims have been used for today.');
      return;
    }
    gameAudio.play(kind==='offline'?'coin_pop':'task_claim');
    const remaining=adFreeRewardsRemaining(useGameStore.getState().game.dailyAdFreeClaims);
    notify(result+' · '+remaining+'/'+AD_FREE_DAILY_REWARD_LIMIT+' No Ads claims left today');
    if(kind==='offline')setModal(null);
  };

  const floor=()=>{
    const upgrades=FLOOR_UPGRADES[group];
    const production=FACILITY_PRODUCTION[active.id]||FACILITY_PRODUCTION['garage-bench'];
    const capacity=batchCapacity(game);
    const boostClock=(endsAt:number)=>{const remaining=Math.max(0,Math.ceil((endsAt-Date.now())/1000));return remaining?`${Math.floor(remaining/60)}:${String(remaining%60).padStart(2,'0')}`:'';};
    const speedTimer=boostClock(game.speedBoostEndsAt),incomeTimer=boostClock(game.boostEndsAt);
    return <ScrollView contentContainerStyle={S.content}>
      <View style={S.row}><View style={{flex:1}}><Text style={S.eyebrow}>{active.name}</Text><Text style={S.title}>Production floor</Text></View></View>
      <View style={S.row}><Btn title={hasNoAdsEntitlement?`+5 CORES · CLAIM · ${noAdsClaimsRemaining}/${AD_FREE_DAILY_REWARD_LIMIT}`:'ADS UNAVAILABLE'} kind="soft" icon={ARTWORK.ui.boostBonus} disabled={!canClaimAdFreeReward} onPress={()=>reward('gem')}/><Btn title={speedTimer?`⚡ SPEED ×2 · ${speedTimer}`:hasNoAdsEntitlement?`⚡ SPEED ×2 · CLAIM · ${noAdsClaimsRemaining}/${AD_FREE_DAILY_REWARD_LIMIT}`:'⚡ SPEED ×2 · ADS UNAVAILABLE'} disabled={!canClaimAdFreeReward} icon={ARTWORK.ui.boostSpeed} onPress={()=>reward('speed')}/><Btn title={incomeTimer?`↗ INCOME ×2 · ${incomeTimer}`:hasNoAdsEntitlement?`↗ INCOME ×2 · CLAIM · ${noAdsClaimsRemaining}/${AD_FREE_DAILY_REWARD_LIMIT}`:'↗ INCOME ×2 · ADS UNAVAILABLE'} disabled={!canClaimAdFreeReward} kind="green" icon={ARTWORK.ui.boostIncome} onPress={()=>reward('income')}/></View>
      <Text style={S.tiny}>{rewardPolicyLabel}</Text>
      <Card>
        <View style={S.row}><View><Text style={S.eyebrow}>LIVE LINE STATUS</Text><Text style={S.title}>{production.lineTitle}</Text></View><View style={{alignItems:'flex-end'}}><Text style={S.good}>● LINE OPEN</Text><Text style={S.tiny}>Batch {Math.floor(game.totalDispatches)+1}</Text></View></View>
        <ProductionFloorScene
          facilityName={active.name}
          sector={active.sector}
          production={production}
          activeTeam={game.activeTeam}
          engineerIds={game.engineerIds}
          unitPaths={game.settings.unitPaths}
          batchProgress={game.batchProgress}
          capacity={capacity}
          totalDispatches={game.totalDispatches}
          boardsInspected={game.boardsInspected}
          boardsPerBatch={boardsPerBatch(game)}
          payoutLabel={'+' + peso(batchPayout(game,1))}
          stationBoostPercent={stationProgressFraction(game)*100}
          productionSpeed={productionSpeedMultiplier(game)}
          speedBoostActive={game.speedBoostEndsAt>Date.now()}
          appActive={appActive}
          onTrayPress={()=>{gameAudio.play('ui_tap');void tapHaptic(useGameStore.getState().game.settings.haptics);}}
          onStationPress={(title) => {
            const now = Date.now();
            const remaining = stationCooldownUntil.current - now;
            if (remaining > 0) {
              notify(`Station recharging · ${Math.ceil(remaining / 1000)}s`);
              return;
            }
            const processed = useGameStore.getState().processStation();
            if (processed) {
              stationCooldownUntil.current = now + 4000;
              gameAudio.play('station_boost_tap');
              void tapHaptic(useGameStore.getState().game.settings.haptics);
              const dispatchNote = processed.completedBatches ? ` · ${processed.completedBatches} batch dispatched` : '';
              const bonusNote = processed.bonusBoards ? ` · +${processed.bonusBoards} bonus board` : '';
              notify(`${title} processed · +${processed.progressPercent.toFixed(1)}% batch progress${dispatchNote}${bonusNote}`);
            }
          }}
        />
        <View style={S.row}><Text style={S.label}>Batch capacity</Text><Text style={S.good}>{capacity} work slots · {boardsPerBatch(game)} boards / dispatch</Text></View><View style={S.row}><Text style={S.label}>Batch payout</Text><Text style={S.good}>+18 XP · {peso(batchPayout(game,1))} credits</Text></View>
      </Card>
      <Segments items={['FACILITY','LINE','STATIONS']} value={group} onChange={v=>setGroup(v as UpgradeGroup)}/>
      <View style={S.row}>{upgrades.map(u=>{const level=game.upgradeLevels[u.id]||0,cost=upgradeCost(u.baseCost,u.growth,level),masteryReady=game.prestigeCount>=1,atLimit=level>=MAX_SAVE_PROGRESSION_LEVEL;return <View key={u.id} style={S.smallCard}>
        <Text style={S.eyebrow}>{u.title}</Text><Text style={S.label}>{atLimit?'MAX LEVEL':level>=60?'Mastery +'+(level-60):'Lv. '+level}</Text><Text style={S.good}>{u.bonus}</Text>
        <Btn title={atLimit?'MAX · SAVE LIMIT':level>=60?(masteryReady?'MASTERY · '+peso(cost):'MAX · TAPE-OUT TO MASTER'):peso(cost)} disabled={atLimit||(level>=60&&!masteryReady)||game.credits<cost} onPress={()=>{if(useGameStore.getState().buyUpgrade(u.id,group)){gameAudio.play('upgrade_buy');notify(`${u.title} upgraded`);}}}/>
      </View>;})}</View>
    </ScrollView>;
  };
  const facilities=()=>{
    const list=FACILITIES.filter(f=>f.sector===sector);
    const selected=list.find(f=>f.id===selectedFacilityId)||list[0];
    const sectorStatus=getSectorUnlockStatus(sector,game.unlockedFacilityIds);
    const slots=[{left:'3%',top:10},{left:'54%',top:10},{left:'3%',top:105},{left:'54%',top:105},{left:'3%',top:200},{left:'54%',top:200},{left:'29%',top:295}];
    return <ScrollView contentContainerStyle={S.content}>
      <View style={S.row}><Text style={S.title}>Facilities</Text><Text style={S.good}>{list.filter(f=>game.unlockedFacilityIds.includes(f.id)).length}/{list.length} OPEN</Text></View>
      <Card>
        <View style={S.row}>
          <View style={{flex:1,gap:3}}>
            <Text style={S.eyebrow}>NATIONAL CAMPAIGN · LAUNCH MARKET</Text>
            <Text style={S.title}>{activeCountry.flag} {activeCountry.name}</Text>
          </View>
          <Text style={S.good}>● ACTIVE</Text>
        </View>
        {ARTWORK.campaigns[activeCountry.id]&&<Image source={ARTWORK.campaigns[activeCountry.id]} style={{width:'100%',height:undefined,aspectRatio:3,borderRadius:12}} resizeMode="cover"/>}
        <Text style={S.sub}>Build {activeCountry.name} from its first Garage Bench through the electronics and semiconductor sectors. Every other country begins its own fresh industrial campaign using the same opening progression. Facilities, Credits, Patent Credits, Patent Tree unlocks, and Tape-Out progress are country-specific; your career and collected team remain player-wide.</Text>
        <Text style={S.eyebrow}>PLANNED INTERNATIONAL EXPANSION</Text>
        <View style={S.row}>
          {PLANNED_COUNTRY_CAMPAIGNS.map(country=><View key={country.id} style={[S.pill,{flex:1,opacity:0.82}]}>
            <Text style={{fontSize:18}}>{country.flag}</Text>
            <View style={{flex:1}}>
              <Text style={{fontSize:9,fontWeight:'900',color:C.ink}}>{country.name.toUpperCase()}</Text>
              <Text style={S.tiny}>PLANNED</Text>
            </View>
          </View>)}
        </View>
        <Text style={S.tiny}>MORE COUNTRIES CAN BE ADDED AS THE GAME EXPANDS.</Text>
      </Card>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:7}}>{SECTORS.map(s=>{const status=getSectorUnlockStatus(s.id,game.unlockedFacilityIds);return <Pressable key={s.id} onPress={()=>{setSector(s.id);setSelectedFacilityId(FACILITIES.find(f=>f.sector===s.id)?.id||'');}} style={[S.pill,sector===s.id&&{backgroundColor:C.paleBlue,borderColor:C.blue},!status.unlocked&&{opacity:.72}]}><Image source={ARTWORK.sectors[s.id]} style={{width:28,height:28}} resizeMode="contain"/><Text style={S.pillText}>{s.id}{status.unlocked?'':' 🔒'}</Text></Pressable>;})}</ScrollView>
      <Card><View style={S.row}><Image source={ARTWORK.sectors[sector]} style={{width:76,height:76}} resizeMode="contain"/><View style={{flex:1,gap:4}}><Text style={S.eyebrow}>{SECTORS[sector-1].name}</Text><Text style={S.title}>{SECTORS[sector-1].subtitle}</Text><Text style={sectorStatus.unlocked?S.good:S.tiny}>{sectorStatus.unlocked?"SECTOR "+sector+" ACCESS OPEN":"LOCKED · COMPLETE SECTOR "+sectorStatus.requiredSector}</Text></View></View>{!sectorStatus.unlocked&&<Text style={S.sub}>Still required: {sectorStatus.remaining.map(f=>f.name).join(" · ")}</Text>}<Text style={S.tiny}>SELECT A NODE TO INSPECT ITS PRODUCTION FACILITY</Text></Card>
      <ImageBackground source={ARTWORK.backgrounds.campusMap} resizeMode="cover" imageStyle={{opacity:0.28}} style={{height:380,backgroundColor:'#E4F0F3',borderColor:'#C8DCE3',borderWidth:1,borderRadius:18,overflow:'hidden',position:'relative'}}>
        <View style={{position:'absolute',left:'47%',top:45,width:'7%',height:2,backgroundColor:'#9FC3D1'}}/>
        <View style={{position:'absolute',left:'47%',top:140,width:'7%',height:2,backgroundColor:'#9FC3D1'}}/>
        <View style={{position:'absolute',left:'47%',top:235,width:'7%',height:2,backgroundColor:'#9FC3D1'}}/>
        <View style={{position:'absolute',left:'24%',top:80,width:2,height:25,backgroundColor:'#9FC3D1'}}/>
        <View style={{position:'absolute',left:'75%',top:80,width:2,height:25,backgroundColor:'#9FC3D1'}}/>
        <View style={{position:'absolute',left:'24%',top:175,width:2,height:25,backgroundColor:'#9FC3D1'}}/>
        <View style={{position:'absolute',left:'75%',top:175,width:2,height:25,backgroundColor:'#9FC3D1'}}/>
        <View style={{position:'absolute',left:'24%',top:270,width:2,height:28,backgroundColor:'#9FC3D1'}}/>
        <View style={{position:'absolute',left:'75%',top:270,width:2,height:25,backgroundColor:'#9FC3D1'}}/>
        <View style={{position:'absolute',left:'50%',top:270,width:2,height:25,backgroundColor:'#9FC3D1'}}/>
        {list.map((f,index)=>{
          const opened=game.unlockedFacilityIds.includes(f.id),active=game.activeFacilityId===f.id,isSelected=selected?.id===f.id;
          const slot=slots[index]||{left:'29%',top:10+index*88};
          return <Pressable key={f.id} onPress={()=>setSelectedFacilityId(f.id)} style={{position:'absolute',left:slot.left,top:slot.top,width:'43%',height:72,backgroundColor:isSelected?'#F4F0FF':'#FFFFFF',borderWidth:isSelected?2:1,borderColor:isSelected?C.violet:opened?'#A9D8BA':C.line,borderRadius:13,padding:7,justifyContent:'space-between'}}>
            <View style={{flexDirection:'row',alignItems:'center',gap:4}}><Image source={ARTWORK.facilities[f.id]} style={{width:32,height:32,opacity:opened?1:0.45}} resizeMode="contain"/><View style={{flex:1}}/><Image source={opened?ARTWORK.ui.iconCheck:ARTWORK.ui.iconLock} style={{width:16,height:16}} resizeMode="contain"/><Text style={{fontSize:8,fontWeight:'900',color:opened?C.greenDeep:C.muted}}>{active?'ACTIVE':opened?'OPEN':sectorStatus.unlocked?'LOCKED':'SECTOR LOCKED'}</Text></View>
            <Text numberOfLines={1} style={{fontSize:9,fontWeight:'900',color:C.ink}}>{f.name}</Text>
            <Text numberOfLines={1} style={{fontSize:8,color:C.muted}}>{opened?`+${peso(f.income)}/min`:sectorStatus.unlocked?`${peso(f.unlockCost)} to unlock`:`Complete Sector ${sector-1}`}</Text>
          </Pressable>;
        })}
        <View style={{position:'absolute',right:9,bottom:8,backgroundColor:'#D5E8E6',borderRadius:9,paddingHorizontal:8,paddingVertical:5}}><Text style={{fontSize:8,color:'#477B77',fontWeight:'900'}}>CIRCUIT CAMPUS · SECTOR {sector}</Text></View>
      </ImageBackground>
      {selected&&<Card>
        <Image source={ARTWORK.facilities[selected.id]} style={{width:'100%',height:150}} resizeMode="contain"/>
        <View style={S.row}><View style={{flex:1}}><Text style={S.eyebrow}>SELECTED FACILITY</Text><Text style={S.title}>{selected.name}</Text><Text style={S.sub}>{selected.subtitle}</Text></View><Text style={game.unlockedFacilityIds.includes(selected.id)?S.good:S.tiny}>{game.unlockedFacilityIds.includes(selected.id)?'● OPEN':sectorStatus.unlocked?'LOCKED':'SECTOR LOCKED'}</Text></View>
        <View style={S.row}><Text style={S.sub}>Passive income</Text><Text style={S.good}>+{peso(selected.income)}/min</Text></View>
        {!sectorStatus.unlocked&&!game.unlockedFacilityIds.includes(selected.id)&&<Text style={S.sub}>Unlock all Sector {sectorStatus.requiredSector} facilities before opening this node.</Text>}
        <Btn title={game.unlockedFacilityIds.includes(selected.id)?(game.activeFacilityId===selected.id?'ACTIVE FACILITY':'GO TO FLOOR'):!sectorStatus.unlocked?'COMPLETE SECTOR '+sectorStatus.requiredSector:'UNLOCK · '+peso(selected.unlockCost)} kind={game.unlockedFacilityIds.includes(selected.id)?'green':'blue'} disabled={!game.unlockedFacilityIds.includes(selected.id)&&(!sectorStatus.unlocked||game.credits<selected.unlockCost)} onPress={()=>{const s=useGameStore.getState();if(game.unlockedFacilityIds.includes(selected.id)){s.selectFacility(selected.id);setTab('floor');}else if(s.unlockFacility(selected.id)){gameAudio.play('facility_unlock');notify(selected.name+' unlocked');}}}/>
      </Card>}
      <Card><Text style={S.eyebrow}>TAPE-OUT PRESTIGE</Text><Text style={S.label}>{game.runLifetimeCredits>=PRESTIGE_THRESHOLD*Math.pow(2.5,game.prestigeCount)?'Tape-Out is ready':'Build lifetime run credits to qualify'}</Text><Btn title="CAREER PROFILE" kind="soft" onPress={()=>setModal('profile')}/></Card>
    </ScrollView>;
  };
  const research=()=> <ScrollView contentContainerStyle={S.content}><View style={S.row}><Text style={S.title}>R&D</Text></View>{RD_UPGRADES.map(r=>{const level=game.rdLevels[r.id]||0,cost=researchCost(r.baseCost,r.growth,level,game),unlocked=game.unlockedFacilityIds.includes(r.unlock),atLimit=level>=MAX_SAVE_PROGRESSION_LEVEL;return <Card key={r.id}><View style={S.row}><View style={{width:42,height:42,borderRadius:12,backgroundColor:C.paleBlue,alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:20,color:C.blue}}>{r.icon}</Text></View><View style={{flex:1}}><Text style={S.label}>{r.title}</Text><Text style={S.sub}>{r.description}</Text><Text style={S.good}>{atLimit?'MAX LEVEL':level>=60?'Mastery +'+(level-60):'Lv. '+level+'/60'}</Text></View></View><Btn title={atLimit?'MAX · SAVE LIMIT':!unlocked?`UNLOCKS WITH ${FACILITIES.find(f=>f.id===r.unlock)?.name||'FACILITY'}`:level>=60?(game.prestigeCount>=1?'MASTERY · '+peso(cost):'MAX · TAPE-OUT TO MASTER'):`RESEARCH · ${peso(cost)}`} kind={unlocked?'blue':'soft'} disabled={atLimit||!unlocked||(level>=60&&game.prestigeCount<1)||game.credits<cost} onPress={()=>{if(useGameStore.getState().buyRd(r.id)){gameAudio.play('upgrade_buy');notify(`${r.title} researched`);}}}/></Card>;})}</ScrollView>;
  const team=()=>{
    const owned=teamMode==='ENGINEERS'?ENGINEERS.filter(e=>game.engineerIds.includes(e.id)):EQUIPMENT.filter(e=>game.equipmentIds.includes(e.id));
    const activeEngineerIds=new Set(Object.values(game.activeTeam));
    const engineerTotalBoost=ENGINEERS.filter(e=>activeEngineerIds.has(e.id)&&game.engineerIds.includes(e.id)).reduce((sum,e)=>sum+engineerPower(e,game.engineerStars[e.id]||1,game.engineerMastery[e.id]||0),0);
    const bestAssigned=(['Lead','Diagnostics','Supply','QA'] as const).every(role=>{
      const best=ENGINEERS.filter(e=>e.role===role&&game.engineerIds.includes(e.id)).sort((a,b)=>engineerPower(b,game.engineerStars[b.id]||1,game.engineerMastery[b.id]||0)-engineerPower(a,game.engineerStars[a.id]||1,game.engineerMastery[a.id]||0))[0];
      return best?game.activeTeam[role]===best.id:!game.activeTeam[role];
    });
    return <ScrollView contentContainerStyle={S.content}><Text style={S.title}>My Team</Text><Segments items={['ENGINEERS','EQUIPMENT']} value={teamMode} onChange={setTeamMode}/><Text style={S.tiny}>{rewardPolicyLabel}</Text>
      {teamMode==='ENGINEERS'?<><Card><View style={S.row}><View><Text style={S.eyebrow}>TOTAL BOOST</Text><Text style={S.title}>+{Math.round(engineerTotalBoost*100)}% active roster</Text></View><Text style={S.good}>{owned.length}/{ENGINEERS.length} hired</Text></View><View style={S.separator}/><Text style={S.label}>ACTIVE ROSTER</Text><View style={S.grid}>{(['Lead','Diagnostics','Supply','QA'] as const).map(role=>{const id=game.activeTeam[role],e=ENGINEERS.find(x=>x.id===id),stars=e?game.engineerStars[e.id]||0:0,mastery=e?game.engineerMastery[e.id]||0:0;return <Pressable key={role} disabled={!e} onPress={()=>{if(e){setReveal(e.id);setModal('card-detail');}}} style={[S.smallCard,{width:'23.5%'}]}><Image source={ARTWORK.roles[role]} style={{width:36,height:36}} resizeMode="contain"/><Text style={S.eyebrow}>{role.toUpperCase()}</Text><Text numberOfLines={2} style={S.label}>{e?e.name:'Unassigned'}</Text><Text style={S.tiny}>{e?e.rarity+' · '+stars+'/5★ · M+'+mastery:'OPEN SLOT'}</Text><Text style={S.good}>{e?'+'+Math.round(engineerPower(e,stars,mastery)*100)+'%':'—'}</Text></Pressable>;})}</View><Btn title={bestAssigned?'BEST TEAM ALREADY ASSIGNED':'ASSIGN BEST'} kind={bestAssigned?'soft':'green'} disabled={bestAssigned} onPress={()=>{useGameStore.getState().assignBest();notify('Best available engineers assigned');}}/></Card>
        <Card><View style={S.row}><View style={{flex:1}}><Text style={S.eyebrow}>RECRUITMENT</Text><Text style={S.title}>Engineer Hiring</Text></View><Btn title="ⓘ DROP RATES" kind="soft" onPress={()=>setModal('odds-engineer')}/></View><Text style={S.sub}>Duplicates raise stars. A duplicate beyond 5/5 becomes a Wildcard Shard.</Text>
          <View style={{flexDirection:'row',justifyContent:'space-around'}}><Image source={ARTWORK.gacha.hireBasic} style={{width:104,height:90}} resizeMode="contain"/><Image source={ARTWORK.gacha.hirePremium} style={{width:104,height:90}} resizeMode="contain"/></View><Segments items={['BASIC HIRE','PREMIUM HIRE']} value={hireTier==='basic'?'BASIC HIRE':'PREMIUM HIRE'} onChange={v=>setHireTier(v==='BASIC HIRE'?'basic':'premium')}/>
          <View style={S.row}><Btn title={hasNoAdsEntitlement?`NO-ADS BASIC HIRE · ${noAdsClaimsRemaining}/${AD_FREE_DAILY_REWARD_LIMIT} CLAIMS`:'REWARDED ADS UNAVAILABLE'} kind="green" disabled={!canClaimAdFreeReward} onPress={()=>reward('engineer')}/><Btn title={hireTier==='basic'?'HIRE · 6 GEMS':'PREMIUM · 25 GEMS'} disabled={game.gems<(hireTier==='basic'?6:25)} onPress={()=>revealPull(useGameStore.getState().pullEngineer(hireTier==='basic'?6:25,hireTier==='premium'),'engineer')}/></View>
          <View style={{flexDirection:'row',alignItems:'center',gap:6}}><Image source={ARTWORK.currency.wildcard} style={{width:22,height:22}}/><Text style={S.tiny}>Wildcard Shards: {game.wildcardShards} · Max-star duplicates convert automatically into shards.</Text></View>
        </Card>
        <View style={S.grid}>{ENGINEERS.map(e=>{const stars=game.engineerStars[e.id]||0,has=game.engineerIds.includes(e.id);return <Pressable key={e.id} disabled={!has} onPress={()=>{setReveal(e.id);setModal('card-detail');}} style={[S.smallCard,{width:'23.5%',opacity:has?1:.48,borderColor:e.rarity==='Legendary'?'#E5B951':e.rarity==='Epic'?C.violet:e.rarity==='Rare'?C.blue:C.line}]}><Image source={ARTWORK.engineers[e.id]} style={{width:'100%',height:76,opacity:has?1:0.35}} resizeMode="contain"/><Text numberOfLines={2} style={S.label}>{has?e.name:'Not received'}</Text><Text style={S.tiny}>{e.rarity} · {stars}/5★ · M+{game.engineerMastery[e.id]||0}</Text><Text style={S.good}>{has?'+'+Math.round(engineerPower(e,stars,game.engineerMastery[e.id]||0)*100)+'% '+e.role:'Not received'}</Text></Pressable>;})}</View>
      </>:<><Card><View style={S.row}><View style={{flex:1}}><Text style={S.eyebrow}>TOTAL BOOST</Text><Text style={S.title}>{Math.round(EQUIPMENT.filter(e=>game.equipmentIds.includes(e.id)).reduce((s,e)=>s+e.boost,0)*100)}% total · {owned.length}/{EQUIPMENT.length}</Text></View><Btn title="ⓘ ODDS" kind="soft" onPress={()=>setModal('odds-equipment')}/></View>{(['Assembly Speed','Batch Income','Diagnostic Speed','Station Income','QA Speed'] as const).map(stat=>{const value=EQUIPMENT.filter(e=>game.equipmentIds.includes(e.id)&&e.stat===stat).reduce((sum,e)=>sum+e.boost,0);return <View key={stat} style={S.row}><Text style={S.sub}>{stat}</Text><Text style={S.good}>+{Math.round(value*100)}%</Text></View>;})}<Text style={S.sub}>All owned tools stack passively across facilities and contribute to the matching production stat.</Text>
          <View style={{flexDirection:'row',justifyContent:'space-around'}}><Image source={ARTWORK.gacha.equipmentBasic} style={{width:104,height:90}} resizeMode="contain"/><Image source={ARTWORK.gacha.equipmentPremium} style={{width:104,height:90}} resizeMode="contain"/></View><Segments items={['BASIC CRATE','PREMIUM CRATE']} value={crateTier==='basic'?'BASIC CRATE':'PREMIUM CRATE'} onChange={v=>setCrateTier(v==='BASIC CRATE'?'basic':'premium')}/>
          <Btn title={hasNoAdsEntitlement?`NO-ADS BASIC CRATE · ${noAdsClaimsRemaining}/${AD_FREE_DAILY_REWARD_LIMIT} CLAIMS`:'REWARDED ADS UNAVAILABLE'} kind="green" disabled={!canClaimAdFreeReward} onPress={()=>reward('equipment')}/>
          <Btn title={crateTier==='basic'?'OPEN CRATE · 3 GEMS':'PREMIUM CRATE · 10 GEMS'} disabled={game.gems<(crateTier==='basic'?3:10)} onPress={()=>revealPull(useGameStore.getState().pullEquipment(crateTier==='basic'?3:10,crateTier==='premium'),'equipment')}/>
          <Text style={S.tiny}>{crateTier==='basic'?'Balanced tools and common equipment':'Better odds for Epic and Legendary equipment'}</Text>
        </Card>
        <Segments items={['Bench','Factory','RF/Comms','Fab']} value={category} onChange={setCategory}/><View style={S.row}><Text style={S.label}>{category} Collection</Text><Text style={S.good}>{EQUIPMENT.filter(e=>e.category===category&&game.equipmentIds.includes(e.id)).length}/{EQUIPMENT.filter(e=>e.category===category).length} owned</Text></View><View style={S.grid}>{EQUIPMENT.filter(e=>e.category===category).map(e=>{const has=game.equipmentIds.includes(e.id);return <Pressable key={e.id} disabled={!has} onPress={()=>{setReveal(e.id);setModal('card-detail');}} style={[S.smallCard,{width:'23.5%',opacity:has?1:.45,borderColor:e.boost>.26?'#E5B951':e.boost>.20?C.violet:e.boost>.10?C.blue:C.line}]}><Image source={ARTWORK.equipment[e.id]} style={{width:'100%',height:76,opacity:has?1:0.35}} resizeMode="contain"/><Text numberOfLines={2} style={S.label}>{e.name}</Text><Text style={S.tiny}>{e.stat}</Text><Text style={S.good}>{has?`+ ${Math.round(e.boost*100)}%`:'Not received'}</Text></Pressable>;})}</View></>}
    </ScrollView>;
  };
  const shop=()=> <ScrollView contentContainerStyle={S.content}>
    <Text style={S.title}>Shop</Text>
    <Card>
      <Text style={S.eyebrow}>GOOGLE PLAY · ONE-TIME PURCHASES</Text>
      <Text style={S.label}>{iapStatus}</Text>
      <Text style={S.sub}>Prices come directly from Google Play for this account and region. Purchases activate only after server verification.</Text>
      {ENABLE_PLAY_BILLING&&!iapConnected&&<Btn title={iapReconnectBusy?'RECONNECTING TO GOOGLE PLAY…':'RETRY GOOGLE PLAY CONNECTION'} kind="soft" disabled={iapReconnectBusy} onPress={()=>void retryPlayStoreConnection()}/>}
      {SHOP_OFFERS.map(offer=>{
        const product=iapProducts.find(item=>item.id===offer.productId&&item.platform==='android');
        const owned=game.ownedPerks.includes(offer.id);
        const price=product?.displayPrice;
        const enabled=ENABLE_PLAY_BILLING&&iapConnected&&iapBillingReady&&Boolean(product)&&!iapBusy&&!iapRestoreBusy&&!owned;
        return <View key={offer.id} style={{gap:6}}>
          <Image source={ARTWORK.banners[offer.id]} style={{width:'100%',height:96,borderRadius:12}} resizeMode="cover"/>
          <View style={S.row}><View style={{flex:1}}><Text style={S.label}>{offer.title}</Text><Text style={S.sub}>{offer.detail}</Text><Text style={S.tiny}>LIFETIME · ONE-TIME · NON-CONSUMABLE</Text></View><Text style={S.good}>{owned?(offer.id==='no-forced-ads'?`OWNED · ${noAdsClaimsRemaining}/${AD_FREE_DAILY_REWARD_LIMIT} CLAIMS TODAY`:'OWNED'):price||'NOT AVAILABLE IN PLAY'}</Text></View>
          <Btn title={owned?'PURCHASED':enabled?'BUY · '+price:iapBusy?'PURCHASE IN PROGRESS':'NOT AVAILABLE YET'} disabled={!enabled} kind="soft" onPress={()=>startStorePurchase(offer.productId)}/>
        </View>;
      })}
    </Card>
    <Card>
      <Text style={S.eyebrow}>CONSUMABLE ITEMS</Text>
      <Text style={S.sub}>Gem and credit packs will be added only after verified one-time delivery and duplicate-purchase protection are ready.</Text>
    </Card>
    <Text style={S.tiny}>{rewardPolicyLabel}</Text>
  </ScrollView>;

  const content=loadError
    ? <View style={[S.content,{flex:1,justifyContent:'center'}]}><Card>
        <Text style={S.title}>Saved progress needs recovery</Text>
        <Text style={S.sub}>{loadError}</Text>
        <Text style={S.sub}>The game has paused its simulation and autosave so the original files are not overwritten. Choose reset only if you accept losing the unreadable local save and its recovery copy.</Text>
        <Btn title="RESET SAVE AND START OVER" onPress={()=>Alert.alert('Start a new game?','This deletes the unreadable local save and its recovery copy. This action cannot be undone.',[{text:'Cancel',style:'cancel'},{text:'Reset save',style:'destructive',onPress:()=>void useGameStore.getState().reset()}])}/>
      </Card></View>
    : tab==='floor'?floor():tab==='facilities'?facilities():tab==='rd'?research():tab==='team'?team():shop();
  return <SafeAreaView style={S.root} edges={['top','left','right','bottom']}><StatusBar style="dark"/><View style={S.shell}>
    <View style={S.header}>
      <View style={S.row}><View style={{flexDirection:'row',gap:6,flex:1}}><View style={S.pill}><Image source={ARTWORK.currency.credits} style={{width:20,height:20}}/><Text style={S.pillText}>{compact(game.credits)}</Text></View><View style={S.pill}><Image source={ARTWORK.currency.gems} style={{width:20,height:20}}/><Text style={S.pillText}>{compact(game.gems)}</Text></View></View><Pressable style={S.icon} onPress={()=>setModal('tasks')}><Image source={ARTWORK.ui.hudTasks} style={{width:24,height:24}} resizeMode="contain"/>{claimableCount>0&&<View style={{position:'absolute',right:4,top:4,width:8,height:8,borderRadius:5,backgroundColor:C.green,borderWidth:1,borderColor:'#fff'}}/>}</Pressable><Pressable style={S.icon} onPress={()=>setModal('settings')}><Image source={ARTWORK.ui.hudSettings} style={{width:24,height:24}} resizeMode="contain"/></Pressable></View>
      <Pressable style={S.card} onPress={()=>setModal('profile')}><View style={S.row}><Text style={S.label}>Lv. {game.careerLevel} · {rankForLevel(game.careerLevel)}</Text><Text style={S.tiny}>{game.prestigeCount?PROCESS_NODES[Math.min(game.prestigeCount,PROCESS_NODES.length-1)]:'CAREER XP'}</Text></View><Meter value={game.careerXp} max={xpForNextLevel(game.careerLevel)}/></Pressable>
      <View style={S.row}><Text style={S.label}>{pageTitle}</Text><View style={S.pill}><Text style={S.eyebrow}>INCOME/MIN</Text><Text style={S.good}>{peso(income)}</Text></View></View>
    </View>
    <View style={{flex:1}}>{hydrated?content:<View style={{flex:1,alignItems:'center',justifyContent:'center'}}><ActivityIndicator color={C.blue}/><Text style={S.sub}>Opening your workshop…</Text></View>}</View>
    <View style={S.dock}>{TABS.map(t=><Pressable key={t.id} onPress={()=>setTab(t.id)} style={[S.tab,tab===t.id&&S.tabActive]}><Image source={t.artwork} style={{width:25,height:25}} resizeMode="contain"/><Text style={[S.tabText,tab===t.id&&{color:C.blue}]}>{t.label}</Text></Pressable>)}</View>
    {!!notice&&<View style={{position:'absolute',bottom:72,alignSelf:'center',backgroundColor:C.ink,paddingHorizontal:16,paddingVertical:10,borderRadius:20}}><Text style={{color:'#fff',fontWeight:'800',fontSize:11}}>{notice}</Text></View>}
    <GameSheet modal={modal} setModal={setModal} game={game} offline={offline} offlineElapsedMs={offlineElapsedMs} reveal={reveal} notify={notify} rewardPolicyLabel={rewardPolicyLabel} rewardOffline={()=>void reward('offline')} tutorialStep={tutorialStep} setTutorialStep={setTutorialStep} hasNoAdsEntitlement={hasNoAdsEntitlement} noAdsClaimsRemaining={noAdsClaimsRemaining} restorePlayPurchases={restorePlayPurchases} iapRestoreBusy={iapRestoreBusy} iapConnected={iapConnected} iapBillingReady={iapBillingReady} iapBusy={iapBusy} iapStatus={iapStatus}/>
  </View></SafeAreaView>;
}

function GameSheet({modal,setModal,game,offline,offlineElapsedMs,reveal,notify,rewardPolicyLabel,rewardOffline,tutorialStep,setTutorialStep,hasNoAdsEntitlement,noAdsClaimsRemaining,restorePlayPurchases,iapRestoreBusy,iapConnected,iapBillingReady,iapBusy,iapStatus}:{modal:string|null;setModal:React.Dispatch<React.SetStateAction<string|null>>;game:GameState;offline:number;offlineElapsedMs:number;reveal:string;notify:(v:string)=>void;rewardPolicyLabel:string;rewardOffline:()=>void;tutorialStep:number;setTutorialStep:React.Dispatch<React.SetStateAction<number>>;hasNoAdsEntitlement:boolean;noAdsClaimsRemaining:number;restorePlayPurchases:(announce?:boolean)=>Promise<void>;iapRestoreBusy:boolean;iapConnected:boolean;iapBillingReady:boolean;iapBusy:boolean;iapStatus:string}){
  const [subtab,setSubtab]=useState('TASKS');
  const [cloudSession,setCloudSession]=useState<CloudSessionInfo|null>(null);
  const [cloudSessionLoadState,setCloudSessionLoadState]=useState<'checking'|'ready'|'error'>('checking');
  const [cloudBusy,setCloudBusy]=useState(false);
  const [cloudNote,setCloudNote]=useState('');
  const close=()=>setModal(null),store=useGameStore.getState();
  useEffect(()=>{
    if(modal!=='settings'||!ENABLE_GUEST_CLOUD_SAVE)return;
    let active=true;
    setCloudSessionLoadState('checking');
    setCloudNote('');
    void getStoredCloudSession().then(session=>{
      if(!active)return;
      setCloudSession(session);
      setCloudSessionLoadState('ready');
      setCloudNote('');
    }).catch(()=>{
      if(!active)return;
      setCloudSessionLoadState('error');
      setCloudNote('Secure device storage could not be read. Cloud Save is locked to protect any existing guest save. Close and reopen Settings to retry.');
    });
    return()=>{active=false;};
  },[modal]);

  const claim=!!game.lastDailyClaimAt&&new Date(game.lastDailyClaimAt).toDateString()===new Date().toDateString();
  const expectedStreak=claim?game.dailyRewardStreak:(game.lastDailyClaimAt&&new Date(game.lastDailyClaimAt).toDateString()===new Date(Date.now()-86400000).toDateString()?game.dailyRewardStreak+1:1);
  const offlineHours=Math.floor(offlineElapsedMs/3600000),offlineMinutes=Math.floor(offlineElapsedMs%3600000/60000);
  const resetAt=new Date();resetAt.setHours(24,0,0,0);
  const resetSeconds=Math.max(0,Math.floor((resetAt.getTime()-Date.now())/1000));
  const resetClock=[Math.floor(resetSeconds/3600),Math.floor((resetSeconds%3600)/60),resetSeconds%60].map(v=>String(v).padStart(2,'0')).join(':');
  const progress=(id:string)=>id==='dispatch'?game.dailyDispatches:id==='inspect'?game.dailyBoardsInspected:id==='play'?Math.floor(game.dailyPlaySeconds/60):id==='upgrade'?game.dailyUpgradeCount:id==='research'?game.dailyResearchCount:game.dailyCollectionCount;
  const cloudErrorText=(error:unknown)=>{
    if(error instanceof CloudSaveApiError&&error.code==='session_expired_or_revoked'){
      setCloudSession(null);
      setCloudNote('The previous guest session expired or was revoked.');
      return 'This guest session expired or was revoked. You can create a new guest session, but the previous guest save cannot be recovered without the old device token.';
    }
    return error instanceof CloudSaveApiError?error.message:'A cloud-save operation failed. Your local progress has not been changed.';
  };
  const createCloudAccount=async()=>{
    if(cloudSessionLoadState!=='ready'||cloudSession||cloudBusy)return;
    setCloudBusy(true);
    try{
      const session=await createGuestCloudSession();
      setCloudSession(session);
      setCloudNote('Guest cloud save is enabled on this device.');
      notify('Guest cloud save enabled');
    }catch(error){
      Alert.alert('Cloud Save unavailable',cloudErrorText(error));
    }finally{setCloudBusy(false);}
  };
  const confirmCloudAccount=()=>{
    if(cloudSessionLoadState!=='ready'||cloudSession||cloudBusy)return;
    Alert.alert(
    'Enable Guest Cloud Save?',
    'This creates an anonymous guest account with no email or phone number. Its session is stored securely on this device. Guest accounts cannot yet be recovered on another device; clearing app data or allowing the session to expire after 365 days of inactivity can permanently remove access to the cloud copy. Expired data remains stored for at least 30 days, then is eligible for opportunistic cleanup when later guest sessions are created.',
    [{text:'Cancel',style:'cancel'},{text:'Enable',onPress:()=>void createCloudAccount()}]
    );
  };
  const uploadCloudRevision=async(expectedRevision:number)=>{
    setCloudBusy(true);
    try{
      const result=await uploadGuestCloudSave(useGameStore.getState().game,expectedRevision);
      setCloudNote('Cloud copy updated · revision '+result.revision+'.');
      notify('Local save uploaded to cloud');
    }catch(error){
      if(error instanceof CloudSaveApiError&&error.status===409){
        Alert.alert('Cloud save changed','The remote copy changed after it was checked. Fetch the latest copy before uploading again.');
      }else{
        Alert.alert('Upload failed',cloudErrorText(error));
      }
    }finally{setCloudBusy(false);}
  };
  const uploadLocalToCloud=async()=>{
    if(!cloudSession||cloudBusy)return;
    setCloudBusy(true);
    let remote:CloudSaveSnapshot;
    try{
      remote=await fetchGuestCloudSave();
    }catch(error){
      setCloudBusy(false);
      Alert.alert('Cloud Save unavailable',cloudErrorText(error));
      return;
    }
    setCloudBusy(false);
    if(remote.save){
      const updated=remote.updatedAt?new Date(remote.updatedAt).toLocaleString():'an earlier time';
      Alert.alert(
        'Replace cloud copy?',
        'A cloud save already exists (updated '+updated+'). Uploading will replace that remote copy with this device’s current progress. Your local save stays unchanged.',
        [{text:'Cancel',style:'cancel'},{text:'Replace cloud copy',style:'destructive',onPress:()=>void uploadCloudRevision(remote.revision)}]
      );
      return;
    }
    void uploadCloudRevision(remote.revision||0);
  };
  const applyCloudRestore=async(remote:CloudSaveSnapshot)=>{
    setCloudBusy(true);
    const previousGame=useGameStore.getState().game;
    let replaced=false;
    try{
      const restored={
        ...mergeTrustedMonetizationState(
          validateSave(migrateImportedSave(remote.save)),
          previousGame,
          new Date().toDateString()
        ),
        lastSavedAt:Date.now(),
      };
      // Make the restored state authoritative before queuing its disk write.
      // Any periodic checkpoint queued afterward will therefore use this save.
      useGameStore.getState().replace(restored);
      replaced=true;
      await persistSave(useGameStore.getState().game);
      void restorePlayPurchases(false);
      setCloudNote('Cloud revision '+remote.revision+' restored to this device.');
      notify('Cloud save restored');
    }catch(error){
      if(replaced){
        useGameStore.getState().replace(previousGame);
        await persistSave(useGameStore.getState().game).catch(()=>undefined);
      }
      Alert.alert('Restore rejected',error instanceof Error?error.message:'The cloud save could not be validated. Your local progress was preserved.');
    }finally{setCloudBusy(false);}
  };
  const deleteCloudGuest=async()=>{
    if(!cloudSession||cloudBusy)return;
    setCloudBusy(true);
    try{
      await deleteGuestCloudAccount();
      setCloudSession(null);
      setCloudNote('Guest account and cloud save permanently deleted.');
      notify('Guest cloud data deleted');
    }catch(error){
      Alert.alert('Deletion failed',cloudErrorText(error));
    }finally{setCloudBusy(false);}
  };
  const confirmDeleteCloudGuest=()=>Alert.alert(
    'Delete Guest Cloud Data?',
    'This permanently deletes the guest account, every session for it, and its cloud save. It does not delete this device’s local game progress. This action cannot be undone.',
    [{text:'Cancel',style:'cancel'},{text:'Delete cloud data',style:'destructive',onPress:()=>void deleteCloudGuest()}]
  );
  const restoreCloudToDevice=async()=>{
    if(!cloudSession||cloudBusy)return;
    setCloudBusy(true);
    let remote:CloudSaveSnapshot;
    try{
      remote=await fetchGuestCloudSave();
    }catch(error){
      setCloudBusy(false);
      Alert.alert('Cloud Save unavailable',cloudErrorText(error));
      return;
    }
    setCloudBusy(false);
    if(!remote.save){
      Alert.alert('No cloud save yet','Upload this device’s local save first. No local data has been changed.');
      return;
    }
    const updated=remote.updatedAt?new Date(remote.updatedAt).toLocaleString():'an unknown time';
    Alert.alert(
      'Restore cloud save?',
      'This will replace the progress on this device with cloud revision '+remote.revision+' (updated '+updated+'). Your current local save is retained as the last-known-good recovery copy.',
      [{text:'Cancel',style:'cancel'},{text:'Replace local save',style:'destructive',onPress:()=>void applyCloudRestore(remote)}]
    );
  };
  const body=()=>{
    if(modal==='tutorial'){
      const step=TUTORIAL_STEPS[tutorialStep]||TUTORIAL_STEPS[0];
      const finish=(skipped:boolean)=>{
        store.completeTutorial();
        setTutorialStep(0);
        close();
        notify(skipped?'Tutorial skipped · reopen How to Play in Settings':'Quick start complete · reopen How to Play in Settings');
      };
      return <><View style={S.row}><Text style={S.eyebrow}>QUICK START · STEP {tutorialStep+1} OF {TUTORIAL_STEPS.length}</Text><Btn title="×" kind="soft" onPress={close}/></View><Card><Text style={S.eyebrow}>{step.eyebrow}</Text><Text style={S.title}>{step.title}</Text><Text style={S.sub}>{step.body}</Text></Card><Card style={{backgroundColor:C.paleBlue,borderColor:C.blue}}><Text style={S.label}>ENGINEER TIP</Text><Text style={S.sub}>{step.tip}</Text></Card>{tutorialStep>0&&<Btn title="PREVIOUS STEP" kind="soft" onPress={()=>setTutorialStep(value=>Math.max(0,value-1))}/>}<Btn title="SKIP TUTORIAL" kind="soft" onPress={()=>finish(true)}/><Btn title={tutorialStep===TUTORIAL_STEPS.length-1?'FINISH QUICK START':'NEXT STEP'} kind="green" onPress={()=>tutorialStep===TUTORIAL_STEPS.length-1?finish(false):setTutorialStep(value=>Math.min(TUTORIAL_STEPS.length-1,value+1))}/></>;
    }
    if(modal==='offline')return <><Text style={S.title}>Welcome back, Engineer!</Text><Card><Text style={S.eyebrow}>OFFLINE PRODUCTION</Text><Text style={S.title}>{offlineHours}h {offlineMinutes}m elapsed</Text><Text style={{fontSize:28,fontWeight:'900',color:C.greenDeep}}>+{peso(offline)}</Text><Text style={S.sub}>Your facilities continued producing. Offline time is capped at 8 hours, extendable to 24 hours with the Patent Tree.</Text></Card><Text style={S.tiny}>{rewardPolicyLabel}</Text><Btn title={`CLAIM ${peso(offline)}`} kind="green" onPress={()=>{store.setOfflineClaimed();gameAudio.play('coin_pop');close();}}/><Btn title={hasNoAdsEntitlement?`NO-ADS DOUBLE CLAIM · ${noAdsClaimsRemaining}/${AD_FREE_DAILY_REWARD_LIMIT} CLAIMS`:'DOUBLE CLAIM UNAVAILABLE · REAL ADS NOT CONFIGURED'} kind="soft" disabled={!hasNoAdsEntitlement||noAdsClaimsRemaining===0||offline<=0} onPress={rewardOffline}/></>;
    if(modal==='odds-engineer'||modal==='odds-equipment'){
      const baseRates=modal==='odds-engineer'?ENGINEER_GACHA_RATES:EQUIPMENT_GACHA_RATES;
      const rates={basic:withPatentDropBonus(baseRates.basic,game.patentNodes.includes('drop-rates')),premium:withPatentDropBonus(baseRates.premium,game.patentNodes.includes('drop-rates'))};
      return <><View style={S.row}><Text style={S.title}>{modal==='odds-engineer'?'Engineer Hire Odds':'Equipment Crate Odds'}</Text><Btn title="×" kind="soft" onPress={close}/></View>
        <Text style={S.sub}>The game rolls a rarity first, then selects an item from that rarity. These displayed rates match the in-game weighted roll{game.patentNodes.includes('drop-rates')?' with your Patent Tree bonus':''}.</Text>
        {(['basic','premium'] as const).map(tier=><Card key={tier}><Text style={S.eyebrow}>{tier.toUpperCase()} {modal==='odds-engineer'?'HIRE':'CRATE'}</Text>{(['Common','Rare','Epic','Legendary'] as const).map(rarity=><View key={rarity} style={S.row}><Text style={S.label}>{rarity}</Text><Text style={rarity==='Legendary'?{fontSize:12,fontWeight:'900',color:'#B7791F'}:rarity==='Epic'?{fontSize:12,fontWeight:'900',color:C.violet}:rarity==='Rare'?S.blue:S.sub}>{rates[tier][rarity]}%</Text></View>)}</Card>)}
        <Btn title="CLOSE" kind="soft" onPress={close}/></>;
    }
    if(modal==='card-detail'){
      const engineer=ENGINEERS.find(item=>item.id===reveal),equipment=EQUIPMENT.find(item=>item.id===reveal);
      if(engineer){const stars=game.engineerStars[engineer.id]||0,mastery=game.engineerMastery[engineer.id]||0,shardCost=engineerMasteryCost(mastery),power=engineerPower(engineer,stars,mastery),masteryMaxed=mastery>=MAX_SAVE_PROGRESSION_LEVEL;return <><View style={S.row}><Text style={S.title}>Engineer Profile</Text><Btn title="×" kind="soft" onPress={close}/></View>
        <Card style={{alignItems:'center'}}><Image source={ARTWORK.engineers[engineer.id]} style={{width:132,height:132}} resizeMode="contain"/><Text style={S.title}>{engineer.name}</Text><Text style={S.good}>{engineer.rarity} · {engineer.role}</Text><Text style={S.sub}>Primary stat: +{Math.round(power*100)}% · {stars}/5 stars</Text><Meter value={stars} max={5} color={C.violet}/><View style={S.row}><Text style={S.label}>Engineer Mastery</Text><Text style={S.good}>M+{mastery} · ×{Math.pow(1.01,mastery).toFixed(2)}</Text></View><View style={{flexDirection:'row',alignItems:'center',gap:6}}><Image source={ARTWORK.currency.wildcard} style={{width:22,height:22}}/><Text style={S.sub}>Wildcard Shards: {game.wildcardShards} · {masteryMaxed?'Maximum mastery level reached.':`Next mastery rank costs ${shardCost}.`}</Text></View><Text style={S.sub}>Assign this engineer to the {engineer.role} roster slot. This replaces the current engineer in that role.</Text></Card>
        <Btn title={game.activeTeam[engineer.role]===engineer.id?'CURRENTLY ASSIGNED':'ASSIGN TO '+engineer.role.toUpperCase()} kind="green" disabled={game.activeTeam[engineer.role]===engineer.id} onPress={()=>{store.replace({...store.game,activeTeam:{...store.game.activeTeam,[engineer.role]:engineer.id}});notify(engineer.name+' assigned');close();}}/>
        <Btn title={masteryMaxed?'MAX MASTERY':'RAISE MASTERY · '+shardCost+' SHARDS'} kind="soft" disabled={masteryMaxed||game.wildcardShards<shardCost} onPress={()=>{if(store.buyEngineerMastery(engineer.id))notify(engineer.name+' mastery increased');}}/>
        <Btn title="CLOSE" kind="soft" onPress={close}/></>;}
      if(equipment){return <><View style={S.row}><Text style={S.title}>Equipment Details</Text><Btn title="×" kind="soft" onPress={close}/></View>
        <Card style={{alignItems:'center'}}><Image source={ARTWORK.equipment[equipment.id]} style={{width:132,height:132}} resizeMode="contain"/><Text style={S.title}>{equipment.name}</Text><Text style={S.good}>{equipment.category} · Owned</Text><Text style={S.sub}>{equipment.stat} contribution · Passive equipment boost</Text><Text style={{fontSize:28,fontWeight:'900',color:C.greenDeep}}>+{Math.round(equipment.boost*100)}%</Text><Text style={S.sub}>This tool contributes automatically to the global equipment multiplier.</Text></Card>
        <Btn title="CLOSE" onPress={close}/></>;}
    }
    if(modal==='reveal')return <><Text style={S.title}>Collection unlocked!</Text><Card style={{alignItems:'center',padding:24}}><Text style={{fontSize:44}}>✨</Text><Text style={S.title}>{reveal}</Text><Text style={S.sub}>Added to your collection. Duplicates raise stars to 5/5; further duplicates become Wildcard Shards for uncapped engineer mastery.</Text></Card><Btn title="CONTINUE" onPress={close}/></>;
    if(modal==='profile')return <><Text style={S.title}>Career Profile</Text><Card><Text style={S.eyebrow}>CURRENT RANK</Text><Text style={S.title}>Lv. {game.careerLevel} · {rankForLevel(game.careerLevel)}</Text><Meter value={game.careerXp} max={xpForNextLevel(game.careerLevel)}/><Text style={S.sub}>{compact(game.careerXp)} / {compact(xpForNextLevel(game.careerLevel))} XP</Text><View style={S.row}><Text style={S.label}>Process Node</Text><Text style={S.good}>{PROCESS_NODES[Math.min(game.prestigeCount,PROCESS_NODES.length-1)]}</Text></View><View style={S.row}><View style={{flexDirection:'row',alignItems:'center',gap:6}}><Image source={ARTWORK.currency.patent} style={{width:22,height:22}}/><Text style={S.label}>Patent Credits</Text></View><Text style={S.good}>{game.patentCredits}</Text></View><Text style={S.sub}>Lifetime run credits: {compact(game.runLifetimeCredits)}</Text></Card><Card><Text style={S.eyebrow}>LIFETIME STATISTICS</Text><View style={S.row}><Text style={S.sub}>Batch dispatches</Text><Text style={S.label}>{compact(game.totalDispatches)}</Text></View><View style={S.row}><Text style={S.sub}>Boards inspected</Text><Text style={S.label}>{compact(game.boardsInspected)}</Text></View><View style={S.row}><Text style={S.sub}>Upgrade levels purchased</Text><Text style={S.label}>{compact(game.totalUpgradesPurchased)}</Text></View><View style={S.row}><Text style={S.sub}>R&D levels researched</Text><Text style={S.label}>{compact(game.totalResearchPurchased)}</Text></View><View style={S.row}><Text style={S.sub}>Facility unlocks</Text><Text style={S.label}>{compact(game.totalFacilityUnlocks)}</Text></View><View style={S.row}><Text style={S.sub}>Active play time</Text><Text style={S.label}>{Math.floor(game.totalPlaySeconds/3600)}h {Math.floor(game.totalPlaySeconds%3600/60)}m</Text></View></Card><Text style={S.label}>{getCountryCampaign(game.activeCountryId).name.toUpperCase()} PATENT TREE</Text><Text style={S.sub}>Each unspent Patent Credit adds +10% passive income. Spending one on a node trades that income bonus for its permanent effect.</Text>{PATENT_NODES.map(n=><Card key={n.id}><View style={S.row}><View style={{flex:1}}><Text style={S.label}>{n.name}</Text><Text style={S.sub}>{n.detail}</Text></View><Btn title={game.patentNodes.includes(n.id)?'OWNED':'1 PATENT'} kind="soft" disabled={game.patentNodes.includes(n.id)||game.patentCredits<1} onPress={()=>{if(store.buyPatentNode(n.id))notify(`${n.name} unlocked`);}}/></View></Card>)}<Btn title="TAPE-OUT" kind="green" disabled={game.runLifetimeCredits<PRESTIGE_THRESHOLD*Math.pow(2.5,game.prestigeCount)} onPress={()=>setModal('tapeout')}/><Btn title="CLOSE" kind="soft" onPress={close}/></>;
    if(modal==='tapeout'){const threshold=PRESTIGE_THRESHOLD*Math.pow(2.5,game.prestigeCount),patents=Math.max(1,Math.floor(Math.pow(game.runLifetimeCredits/threshold,.4)));return <><Text style={S.title}>Confirm Tape-Out</Text><Card><Text style={S.eyebrow}>PROCESS NODE</Text><Text style={S.title}>{PROCESS_NODES[Math.min(game.prestigeCount,PROCESS_NODES.length-1)]} → {PROCESS_NODES[Math.min(game.prestigeCount+1,PROCESS_NODES.length-1)]}</Text><Text style={S.label}>Will reset</Text><Text style={S.sub}>Credits, facility unlocks, station upgrades and basic R&D.</Text><Text style={S.label}>Will keep</Text><Text style={S.sub}>Career XP, gems, team, equipment, perks, patents and Patent Tree.</Text><Text style={{fontSize:24,color:C.cyan,fontWeight:'900'}}>+{patents} Patent Credits</Text></Card><Btn title="CONFIRM TAPE-OUT" kind="green" onPress={()=>{const n=store.tapeOut();gameAudio.play('tape_out');void successHaptic(game.settings.haptics);close();notify(`Tape-Out complete · +${n} patents`);}}/><Btn title="CANCEL" kind="soft" onPress={()=>setModal('profile')}/></>;}
    if(modal==='tasks')return <><View style={S.row}><Text style={S.title}>Tasks & Rewards</Text><Btn title="×" kind="soft" onPress={close}/></View><Segments items={['TASKS','DAILY REWARDS']} value={subtab} onChange={setSubtab}/>{subtab==='TASKS'?<><Card><View style={S.row}><View style={{flex:1}}><Text style={S.label}>New tasks in {resetClock}</Text><Text style={S.tiny}>Unclaimed rewards expire at 00:00</Text></View><Text style={S.good}>{game.dailyTaskGemsClaimed}/10 💎</Text></View><Meter value={game.dailyTaskGemsClaimed} max={10} color={C.green}/></Card><ScrollView style={{maxHeight:400}} contentContainerStyle={{gap:8}}>{DAILY_TASKS.map(t=>{const p=Math.min(progress(t.id),t.target),done=p>=t.target,got=game.tasksClaimed.includes(t.id),earned=game.dailyTaskGemRewards[t.id]||0,availableGems=Math.min(t.reward,Math.max(0,10-game.dailyTaskGemsClaimed));return <Card key={t.id}><View style={S.row}><View style={{width:34,height:34,borderRadius:10,backgroundColor:C.paleBlue,alignItems:'center',justifyContent:'center'}}><Image source={ARTWORK.ui.taskIcons[t.id]} style={{width:30,height:30}} resizeMode="contain"/></View><View style={{flex:1}}><Text style={S.label}>{t.title}</Text><Text style={S.tiny}>{pluralize(p,t.unit,t.plural)} / {pluralize(t.target,t.unit,t.plural)}</Text></View><View style={{alignItems:'flex-end'}}><Text style={S.good}>+{availableGems} 💎</Text><Text style={S.tiny}>+25 XP</Text>{availableGems===0&&<Text style={S.tiny}>GEM CAP REACHED</Text>}</View></View><Meter value={p} max={t.target} color={done?C.green:C.blue}/>{got&&<View style={[S.pill,{alignSelf:'flex-start',backgroundColor:'#F0F4F8'}]}><Text style={S.tiny}>✓ +{earned} Gems · +25 XP</Text></View>}<Btn title={got?'CLAIMED':done?'CLAIM':'IN PROGRESS'} kind={done&&!got?'green':'soft'} disabled={!done||got} onPress={()=>{if(useGameStore.getState().claimTask(t.id)){gameAudio.play('task_claim');notify('Task reward claimed');}else{gameAudio.play('error_soft');notify('Task is not ready or was already claimed');}}}/></Card>;})}<Text style={S.tiny}>Active minutes and dispatches count only during live play.</Text></ScrollView></>:<>
<Card><Text style={S.eyebrow}>STREAK GEM MILESTONES</Text><View style={S.grid}>{[{day:7,gems:5},{day:15,gems:10},{day:30,gems:30}].map(item=><View key={item.day} style={[S.smallCard,{width:'31.5%'}]}><Text style={S.eyebrow}>DAY {item.day}</Text><Text style={S.title}>💎 {item.gems}</Text><Text style={game.dailyRewardStreak>=item.day?S.good:S.tiny}>{game.dailyRewardStreak>=item.day?'✓ CLAIMED':expectedStreak>=item.day?'UP NEXT':'SOON'}</Text></View>)}</View></Card>
<View style={S.grid}>{[1,2,3,4,5,6].map(day=>{const credits=dailyLoginReward(incomePerMinute(game),day).credits,done=game.dailyRewardStreak>=day,next=expectedStreak===day;return <View key={day} style={[S.smallCard,{width:'31.5%',borderColor:next?C.blue:C.line,backgroundColor:next?C.paleBlue:'#fff'}]}><Text style={S.eyebrow}>DAY {day}</Text><Text style={S.title}>🪙 {compact(credits)}</Text><Text style={done?S.good:S.tiny}>{done?'✓ CLAIMED':next?'NEXT':'SOON'}</Text></View>;})}</View>
<Card style={{backgroundColor:C.paleBlue,borderColor:C.blue}}><View style={S.row}><View style={{flex:1}}><Text style={S.eyebrow}>DAY 7 SUPPLY CRATE</Text><Text style={S.title}>Workshop Supply Crate</Text><Text style={S.sub}>A larger credit shipment, plus the 7-day Silicon Core milestone.</Text></View><Text style={{fontSize:29}}>🎁</Text></View><Text style={{fontSize:22,fontWeight:'900',color:C.gold}}>🪙 +{compact(dailyLoginReward(incomePerMinute(game),7).credits)} Credits</Text><Text style={S.good}>+5 Silicon Cores</Text></Card>
<Btn title={claim?'CLAIMED TODAY':`CLAIM DAY ${expectedStreak} · +${compact(dailyLoginReward(incomePerMinute(game),expectedStreak).credits)} CREDITS`} kind="green" disabled={claim} onPress={()=>{store.claimDaily();gameAudio.play('coin_pop');gameAudio.play('task_claim');notify('Daily login reward claimed');}}/>
</>}</>;
    if(modal==='settings')return <><Text style={S.title}>Settings</Text>{(['music','sounds'] as const).map(key=><Card key={key} style={game.settings.mute?{opacity:.42}:undefined}><View style={S.row}><Text style={S.label}>{key.toUpperCase()}</Text><Text style={game.settings.mute?S.sub:S.good}>{game.settings[key]}%</Text></View><View style={S.row}>{[0,25,50,75,100].map(n=><Pressable key={n} disabled={game.settings.mute} onPress={()=>store.updateSettings({[key]:n})} style={{flex:1,height:7,backgroundColor:game.settings[key]>=n&&!game.settings.mute?C.blue:'#DCE5EE',borderRadius:8}}/>)}</View></Card>)}<Btn title="TEST SOUND" kind="soft" onPress={()=>{gameAudio.play('task_claim');notify('Audio preview played');}}/><Btn title="SUPPORT / FEEDBACK" kind="soft" onPress={()=>{void Linking.openURL('https://github.com/engrken/ECE-Tycoon/issues/new?template=tester_feedback.yml').catch(()=>Alert.alert('Feedback unavailable','Open https://github.com/engrken/ECE-Tycoon/issues/new?template=tester_feedback.yml in your browser to send feedback.'));}} />{(['mute','haptics','unitPaths'] as const).map(key=><Pressable key={key} onPress={()=>store.updateSettings({[key]:!game.settings[key]})} style={[S.card,S.row]}><Text style={S.label}>{key==='unitPaths'?'UNIT PATHS':key.toUpperCase()}</Text><Text style={S.good}>{game.settings[key]?'ON':'OFF'}</Text></Pressable>)}{ENABLE_GUEST_CLOUD_SAVE ? <>
<Text style={S.eyebrow}>CLOUD SAVE</Text><Card style={{backgroundColor:C.paleBlue,borderColor:C.blue}}>
<Text style={S.eyebrow}>OPTIONAL · MANUAL SYNC</Text>
{cloudSessionLoadState==='checking'?<Text style={S.sub}>Checking this device for an existing guest session…</Text>:cloudSessionLoadState==='error'?<Text style={S.sub}>Secure storage could not be read. Guest account creation is disabled so an existing cloud save is not accidentally orphaned. Close and reopen Settings to retry.</Text>:cloudSession?<><Text style={S.good}>GUEST SESSION ACTIVE</Text><Text style={S.sub}>Guest ID · {cloudSession.guestId.slice(0,8).toUpperCase()} · Device session renews when you use Cloud Save and expires after 365 days of inactivity.</Text>
<Btn title={cloudBusy?'PLEASE WAIT...':'UPLOAD THIS DEVICE'} kind="green" disabled={cloudBusy} onPress={()=>void uploadLocalToCloud()}/>
<Btn title="RESTORE FROM CLOUD" kind="soft" disabled={cloudBusy} onPress={()=>void restoreCloudToDevice()}/>
<Btn title="DELETE GUEST CLOUD DATA" kind="soft" disabled={cloudBusy} onPress={confirmDeleteCloudGuest}/></>:<><Text style={S.sub}>Create a device-bound guest session to use cloud saves. No email or phone number is required.</Text><Btn title={cloudBusy?'CREATING GUEST...':'ENABLE GUEST CLOUD SAVE'} kind="green" disabled={cloudBusy} onPress={confirmCloudAccount}/></>}
<Text style={S.tiny}>Cloud sync never runs automatically. Upload and restore require confirmation. Local AsyncStorage remains the offline source of truth.</Text>
{!!cloudNote&&<Text style={S.good}>{cloudNote}</Text>}
</Card>
</> : <><Text style={S.eyebrow}>INTERNAL BUILD</Text><Card style={{backgroundColor:C.paleBlue,borderColor:C.blue}}><Text style={S.eyebrow}>LOCAL GAMEPLAY · LIVE SERVICES NOT CONNECTED</Text><Text style={S.sub}>Progress is saved on this device. Export your JSON save before reinstalling or resetting progress.</Text><Text style={S.sub}>Cloud Save remains disabled until database-enforced player isolation is implemented and reviewed.</Text><Text style={S.sub}>No simulated videos or fake purchase grants are available. Previously verified Google Play entitlements are cached locally; imported files cannot create them. Checkout remains gated until real Play products, server credentials, the purchase ledger, operator flags, and backend deployment are configured. Rewarded ads and Cloud Save remain disabled.</Text></Card></>}<Text style={S.eyebrow}>SAVE DATA</Text><Btn title="EXPORT SAVE (JSON)" kind="soft" onPress={()=>void exportSave(game).then(()=>notify('Export sheet opened'))}/><Btn title={cloudBusy?'PLEASE WAIT...':'IMPORT SAVE'} kind="soft" disabled={cloudBusy} onPress={async()=>{if(cloudBusy)return;setCloudBusy(true);const previous=useGameStore.getState().game;let replaced=false;try{const imported=await importSave();if(imported){
  store.replace(mergeTrustedMonetizationState(imported,previous,new Date().toDateString()));
  replaced=true;
  await persistSave(useGameStore.getState().game);
  notify('Save imported successfully');
  void restorePlayPurchases(false);
}}catch(error){if(replaced){store.replace(previous);await persistSave(useGameStore.getState().game).catch(()=>undefined);}Alert.alert('Import rejected',error instanceof Error?error.message:'This save could not be imported. Your current progress was preserved.');}finally{setCloudBusy(false);}}}/><Btn title={iapRestoreBusy?'CHECKING GOOGLE PLAY…':'RESTORE GOOGLE PLAY PURCHASES'} kind="soft" disabled={!iapConnected||!iapBillingReady||iapRestoreBusy||iapBusy} onPress={()=>void restorePlayPurchases(true)}/><Text style={S.tiny}>{iapStatus}</Text><Btn title="HOW TO PLAY" kind="soft" onPress={()=>{setTutorialStep(0);setModal('tutorial');}}/><Btn title="RESET PROGRESS" disabled={cloudBusy} onPress={()=>Alert.alert('Reset save?','All locally saved progress on this device will be deleted. Export your save as JSON first if you may want to restore it later.',[{text:'Cancel',style:'cancel'},{text:'Reset',style:'destructive',onPress:()=>{void store.reset().then(close).catch(()=>Alert.alert('Reset incomplete','The game was reset in memory, but the local storage update could not be confirmed. Keep the app open and try again.'));}}])}/><Text style={S.tiny}>Bench to Fab · v{CONTENT_VERSION} · {RELEASE_CHANNEL} BUILD · Offline-first local save</Text><Btn title="WHAT'S NEW" kind="soft" onPress={()=>setModal('whatsnew')}/><Btn title="PRIVACY POLICY" kind="soft" onPress={()=>Alert.alert('Privacy','This internal build stores game progress locally on this device. Cloud Save and rewarded advertising are not active. Google Play purchases require real Play products and the server-verification readiness gate. No simulated ad videos or fake purchase grants are used. Export your save as JSON before uninstalling or resetting the app. Review the published privacy policy before any future online services are enabled.')}/><Btn title="CLOSE" kind="soft" onPress={close}/></>;
    if(modal==='whatsnew')return <><Text style={S.title}>What’s New · v{CONTENT_VERSION}</Text><Card><Text style={S.label}>New ECE production progression</Text><Text style={S.sub}>Sectors unlock in order, and each facility has its own engineering station flow.</Text><Text style={S.label}>Expanded engineer mastery</Text><Text style={S.sub}>The 16-engineer roster, Wildcard Shards, and uncapped post-star mastery feed the income model.</Text><Text style={S.label}>Offline audio and daily tasks</Text><Text style={S.sub}>Locally generated sound effects and a 48-second ambient loop are bundled with the game. Daily tasks now show icons, pluralized progress, a midnight reset, and a 10-gem reward cap.</Text><Text style={S.label}>Patent Tree effects</Text><Text style={S.sub}>Faster Start, extra batch capacity, base yield, improved drop rates, automatic upgrades, and the 24-hour offline cap now have functional effects.</Text><Text style={S.label}>New visual asset library</Text><Text style={S.sub}>ECE engineer portraits, role badges, equipment illustrations, sector art, shop banners, currency icons, and tactile hardware UI artwork are now bundled locally for offline use.</Text><Text style={S.label}>Production integrations in progress</Text><Text style={S.sub}>The internal build keeps core gameplay and local saves available while rewarded advertising and Cloud Save are completed. Google Play Billing has a native purchase and server-verification path, but checkout stays unavailable until the production store and backend configuration are complete. Simulated ad videos and fake purchase grants are not available. Export a JSON backup before reinstalling or resetting the app.</Text></Card><Btn title="LET'S BUILD" onPress={()=>{store.replace({...game,lastSeenContentVersion:CONTENT_VERSION});if(!game.tutorialCompleted){setTutorialStep(0);setModal('tutorial');}else close();}}/></>;
    return <><Text style={S.title}>Bench to Fab</Text><Btn title="CLOSE" onPress={close}/></>;
  };
  if(!modal)return null;
  return <Modal visible transparent animationType="slide" onRequestClose={close}><View style={S.modalBg}><View style={S.modal}><View style={{height:4,width:40,borderRadius:5,backgroundColor:'#C7D4E1',alignSelf:'center'}}/><ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{gap:10,paddingBottom:14}}>{body()}</ScrollView></View></View></Modal>;
}
