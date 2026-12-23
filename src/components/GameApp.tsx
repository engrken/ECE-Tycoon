import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator, Alert, Animated, AppState, BackHandler, Modal, Pressable,
  ScrollView, StatusBar, StyleSheet, Text, View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ScreenOrientation from 'expo-screen-orientation';
import { useGameStore } from '../store/useGameStore';
import { COLORS, CONTENT_VERSION } from '../lib/config';
import { FACILITIES, SECTORS } from '../data/facilities';
import { FLOOR_UPGRADES, RD_UPGRADES } from '../data/upgrades';
import { ENGINEERS } from '../data/engineers';
import { EQUIPMENT } from '../data/equipment';
import { SHOP_OFFERS } from '../data/shop';
import { DAILY_TASKS } from '../data/tasks';
import { PATENT_NODES, PRESTIGE_THRESHOLD, PROCESS_NODES } from '../data/prestige';
import { adService } from '../lib/adapters/ads';
import { billing } from '../lib/adapters/billing';
import { tapHaptic, successHaptic } from '../lib/adapters/haptics';
import { exportSave, importSave, persistSave } from '../lib/adapters/storage';
import { incomePerMinute, upgradeCost } from '../engine/economy';
import { compact, peso } from '../engine/format';
import { rankForLevel, xpForNextLevel } from '../engine/progression';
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
const TABS: {id:TabId;label:string;icon:string}[]=[
  {id:'shop',label:'SHOP',icon:'▣'},{id:'facilities',label:'FACILITIES',icon:'⌘'},
  {id:'floor',label:'FLOOR',icon:'⌂'},{id:'rd',label:'R&D',icon:'✧'},{id:'team',label:'TEAM',icon:'♙'}
];
function Btn({title,onPress,kind='blue',disabled=false}:{title:string;onPress:()=>void;kind?:'blue'|'green'|'soft';disabled?:boolean}){
  const haptics=useGameStore(s=>s.game.settings.haptics);
  return <Pressable disabled={disabled} onPress={()=>{void tapHaptic(haptics);onPress();}} style={({pressed})=>[S.btn,kind==='green'&&S.btnGreen,kind==='soft'&&S.btnSoft,disabled&&S.btnDisabled,pressed&&!disabled&&{opacity:.82}]}>
    <Text style={kind==='soft'?S.btnSoftText:S.btnText}>{title}</Text>
  </Pressable>;
}
function Card({children,style}:{children:React.ReactNode;style?:any}){return <View style={[S.card,style]}>{children}</View>;}
function Meter({value,max,color=C.blue}:{value:number;max:number;color?:string}){return <View style={S.track}><View style={[S.fill,{width:`${Math.min(100,Math.max(0,max?100*value/max:0))}%`,backgroundColor:color}]}/></View>;}
function Segments({items,value,onChange}:{items:string[];value:string;onChange:(v:string)=>void}){return <View style={S.segment}>{items.map(x=><Pressable key={x} onPress={()=>onChange(x)} style={[S.seg,value===x&&S.segActive]}><Text style={[S.segText,value===x&&S.segTextActive]}>{x}</Text></Pressable>)}</View>;}

export function GameApp(){
  const game=useGameStore(s=>s.game), hydrated=useGameStore(s=>s.hydrated), offline=useGameStore(s=>s.offlineCredits), loadError=useGameStore(s=>s.loadError);
  const [tab,setTab]=useState<TabId>('floor'),[modal,setModal]=useState<string|null>(null);
  const [group,setGroup]=useState<UpgradeGroup>('FACILITY'),[sector,setSector]=useState(1);
  const [teamMode,setTeamMode]=useState('ENGINEERS'),[category,setCategory]=useState('Bench');
  const [reveal,setReveal]=useState(''),[notice,setNotice]=useState(''),[adSeconds,setAdSeconds]=useState(5);
  const [busy,setBusy]=useState(false),cancelled=useRef(false);
  const dot=useRef(new Animated.Value(0)).current,previousLevel=useRef(1);
  const income=useMemo(()=>incomePerMinute(game),[game]);
  const active=FACILITIES.find(f=>f.id===game.activeFacilityId)||FACILITIES[0];
  const notify=(message:string)=>{setNotice(message);setTimeout(()=>setNotice(''),2200);};

  useEffect(()=>{void useGameStore.getState().init();void ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(()=>{});},[]);
  useEffect(()=>{if(!hydrated||loadError)return;const timer=setInterval(()=>{void useGameStore.getState().checkpoint().catch(()=>{});},15000);return()=>clearInterval(timer);},[hydrated,loadError]);
  useEffect(()=>{if(!hydrated||loadError)return;const timer=setInterval(()=>useGameStore.getState().tick(1),1000);return()=>clearInterval(timer);},[hydrated,loadError]);
  useEffect(()=>{const sub=AppState.addEventListener('change',state=>{if(state==='active')useGameStore.getState().resumeFromBackground();else void useGameStore.getState().checkpoint();});return()=>sub.remove();},[]);
  useEffect(()=>{if(hydrated&&offline>0)setModal('offline');},[hydrated,offline]);
  useEffect(()=>{if(hydrated&&!loadError&&game.lastSeenContentVersion!==CONTENT_VERSION&&offline<=0&&!modal)setModal('whatsnew');},[hydrated,loadError,game.lastSeenContentVersion,offline,modal]);
  useEffect(()=>{if(hydrated&&game.careerLevel>previousLevel.current)void successHaptic(game.settings.haptics);previousLevel.current=game.careerLevel;},[game.careerLevel,game.settings.haptics,hydrated]);
  useEffect(()=>{const sub=BackHandler.addEventListener('hardwareBackPress',()=>{if(modal){if(modal==='ad')cancelled.current=true;setModal(null);return true;}if(tab!=='floor'){setTab('floor');return true;}Alert.alert('Exit Bench to Fab?','Progress is saved automatically.',[{text:'Stay',style:'cancel'},{text:'Exit',style:'destructive',onPress:()=>void persistSave(useGameStore.getState().game)}]);return true;});return()=>sub.remove();},[modal,tab]);
  useEffect(()=>{const animation=Animated.loop(Animated.timing(dot,{toValue:1,duration:4200,useNativeDriver:true}));animation.start();return()=>animation.stop();},[]);

  const reward=async(kind:'income'|'speed'|'gem'|'engineer'|'equipment')=>{
    if(busy)return;setBusy(true);cancelled.current=false;setAdSeconds(5);setModal('ad');
    let seconds=5;const timer=setInterval(()=>{seconds=Math.max(0,seconds-1);setAdSeconds(seconds);},1000);
    try{
      const result=game.ownedPerks.includes('no-forced-ads')?{completed:true}:await adService.showRewarded();
      if(result.completed&&!cancelled.current){
        const s=useGameStore.getState();
        if(kind==='income'||kind==='speed'){s.applyBoost(kind);notify(`${kind==='income'?'Income':'Speed'} x2 active for 2 minutes`);}
        else if(kind==='gem')notify(s.claimDailyGems()?'+5 Silicon Cores':'Daily gem claim limit reached');
        else if(kind==='engineer'){setReveal(s.pullEngineer(0,true));setModal('reveal');}
        else {setReveal(s.pullEquipment(0,true));setModal('reveal');}
        void successHaptic(game.settings.haptics);
      }
    }finally{clearInterval(timer);setBusy(false);if(!cancelled.current)setModal(current=>current==='ad'?null:current);}
  };
  const purchase=(id:string,title:string)=>Alert.alert('Test Purchase',`Simulated mode only. ${title} will be granted locally; no payment is made.`,[{text:'Cancel',style:'cancel'},{text:'Confirm',onPress:()=>{useGameStore.getState().buyMockProduct(id);notify(`${title} added`);}}]);

  const floor=()=>{
    const upgrades=FLOOR_UPGRADES[group];
    return <ScrollView contentContainerStyle={S.content}>
      <View style={S.row}><View style={{flex:1}}><Text style={S.eyebrow}>{active.name}</Text><Text style={S.title}>Production floor</Text></View><View style={S.pill}><Text style={S.good}>●</Text><Text style={S.pillText}>{peso(income)}/MIN</Text></View></View>
      <View style={S.row}><Btn title="ADS / STARTER" kind="soft" onPress={()=>reward('gem')}/><Btn title="⚡ SPEED ×2" onPress={()=>reward('speed')}/><Btn title="↗ INCOME ×2" kind="green" onPress={()=>reward('income')}/></View>
      <Card>
        <View style={S.row}><View><Text style={S.eyebrow}>LIVE LINE STATUS</Text><Text style={S.title}>ESD PRODUCTION BAY</Text></View><View style={{alignItems:'flex-end'}}><Text style={S.good}>● LINE OPEN</Text><Text style={S.tiny}>Batch {Math.floor(game.totalDispatches)+1}</Text></View></View>
        <View style={S.scene}>
          <View style={S.row}><Text style={S.eyebrow}>INCOMING JOBS</Text><Text style={S.good}>● ● ● ●</Text></View>
          <View style={{height:22,backgroundColor:'#D6E4EF',borderRadius:9,justifyContent:'center',overflow:'hidden'}}>
            <Animated.View style={{height:8,width:38,borderRadius:7,backgroundColor:C.green,transform:[{translateX:dot.interpolate({inputRange:[0,1],outputRange:[0,260]})}]}}/>
          </View>
          <View style={S.grid}>
            {[
              ['⌕','DIAGNOSTIC BAY','Fault inspection'],
              ['▦','BURN-IN RACK','Queue and test'],
              ['⌁','REWORK KIOSK','Instant fix bonus'],
              ['⇢','OUTPUT AIRLOCK','Batch shipment']
            ].map(([icon,title,subtitle],i)=><Pressable key={title} onPress={()=>{useGameStore.getState().addXp(2);notify(i===2?'Instant Fix bonus processed':'Station accelerated');}} style={S.station}>
              <Text style={{fontSize:20,color:C.blue}}>{icon}</Text><Text style={S.label}>{title}</Text><Text style={S.tiny}>{subtitle}</Text>
            </Pressable>)}
          </View>
          <View style={S.row}><Text style={S.eyebrow}>SHIPMENT RIG</Text><Text style={S.good}>{Math.floor(game.batchProgress/24*100)}% LOADING</Text></View>
          <Meter value={game.batchProgress%24} max={24} color={C.green}/>
          <Text style={S.tiny}>{game.totalDispatches} batches dispatched · {game.boardsInspected} boards inspected</Text>
        </View>
        <View style={S.row}><Text style={S.label}>Batch throughput</Text><Text style={S.good}>+18 XP / dispatch</Text></View>
      </Card>
      <Segments items={['FACILITY','LINE','STATIONS']} value={group} onChange={v=>setGroup(v as UpgradeGroup)}/>
      <View style={S.row}>{upgrades.map(u=>{const level=game.upgradeLevels[u.id]||0,cost=upgradeCost(u.baseCost,u.growth,level);return <View key={u.id} style={S.smallCard}>
        <Text style={S.eyebrow}>{u.title}</Text><Text style={S.label}>Lv. {level}</Text><Text style={S.good}>{u.bonus}</Text>
        <Btn title={level>=60?'MAX':peso(cost)} disabled={level>=60||game.credits<cost} onPress={()=>{if(useGameStore.getState().buyUpgrade(u.id,group))notify(`${u.title} upgraded`);}}/>
      </View>;})}</View>
    </ScrollView>;
  };
  const facilities=()=>{
    const list=FACILITIES.filter(f=>f.sector===sector);
    return <ScrollView contentContainerStyle={S.content}><View style={S.row}><Text style={S.title}>Facilities</Text><Text style={S.good}>{game.unlockedFacilityIds.length}/{FACILITIES.length} OPEN</Text></View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:7}}>{SECTORS.map(s=><Pressable key={s.id} onPress={()=>setSector(s.id)} style={[S.pill,sector===s.id&&{backgroundColor:C.paleBlue,borderColor:C.blue}]}><Text style={S.pillText}>{s.icon} {s.id}</Text></Pressable>)}</ScrollView>
      <Card><Text style={S.eyebrow}>{SECTORS[sector-1].name}</Text><Text style={S.title}>{SECTORS[sector-1].subtitle}</Text></Card>
      {list.map(f=>{const opened=game.unlockedFacilityIds.includes(f.id),selected=game.activeFacilityId===f.id;return <Card key={f.id}>
        <View style={S.row}><View style={{flex:1}}><Text style={S.label}>{f.name}</Text><Text style={S.sub}>{f.subtitle}</Text><Text style={S.good}>+{peso(f.income)}/min passive</Text></View><View style={{alignItems:'flex-end'}}><Text style={opened?S.good:S.tiny}>{opened?'● OPEN':'LOCKED'}</Text><Text style={S.tiny}>{f.short}</Text></View></View>
        <Btn title={opened?(selected?'ACTIVE FACILITY':'GO TO FLOOR'): `UNLOCK · ${peso(f.unlockCost)}`} kind={opened?'green':'blue'} disabled={!opened&&game.credits<f.unlockCost} onPress={()=>{const s=useGameStore.getState();if(opened){s.selectFacility(f.id);setTab('floor');}else if(s.unlockFacility(f.id))notify(`${f.name} unlocked`);}}/>
      </Card>;})}
      <Card><Text style={S.eyebrow}>TAPE-OUT PRESTIGE</Text><Text style={S.label}>{game.runLifetimeCredits>=PRESTIGE_THRESHOLD*Math.pow(2.5,game.prestigeCount)?'Tape-Out is ready':'Build lifetime run credits to qualify'}</Text><Btn title="CAREER PROFILE" kind="soft" onPress={()=>setModal('profile')}/></Card>
    </ScrollView>;
  };
  const research=()=> <ScrollView contentContainerStyle={S.content}><View style={S.row}><Text style={S.title}>R&D</Text><Text style={S.good}>{peso(income)}/MIN</Text></View>{RD_UPGRADES.map(r=>{const level=game.rdLevels[r.id]||0,cost=upgradeCost(r.baseCost,r.growth,level),unlocked=game.unlockedFacilityIds.includes(r.unlock);return <Card key={r.id}><View style={S.row}><View style={{width:42,height:42,borderRadius:12,backgroundColor:C.paleBlue,alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:20,color:C.blue}}>{r.icon}</Text></View><View style={{flex:1}}><Text style={S.label}>{r.title}</Text><Text style={S.sub}>{r.description}</Text><Text style={S.good}>Lv. {level}/60 · +{level*5}% efficiency</Text></View></View><Btn title={!unlocked?`UNLOCKS WITH ${FACILITIES.find(f=>f.id===r.unlock)?.name||'FACILITY'}`:level>=60?'MAX':`RESEARCH · ${peso(cost)}`} kind={unlocked?'blue':'soft'} disabled={!unlocked||level>=60||game.credits<cost} onPress={()=>{if(useGameStore.getState().buyRd(r.id))notify(`${r.title} researched`);}}/></Card>;})}</ScrollView>;
  const team=()=>{
    const owned=teamMode==='ENGINEERS'?ENGINEERS.filter(e=>game.engineerIds.includes(e.id)):EQUIPMENT.filter(e=>game.equipmentIds.includes(e.id));
    return <ScrollView contentContainerStyle={S.content}><Text style={S.title}>My Team</Text><Segments items={['ENGINEERS','EQUIPMENT']} value={teamMode} onChange={setTeamMode}/>
      {teamMode==='ENGINEERS'?<><Card><View style={S.row}><Text style={S.label}>ACTIVE ROSTER</Text><Text style={S.good}>{owned.length}/{ENGINEERS.length} hired</Text></View>{(['Lead','Diagnostics','Supply','QA'] as const).map(role=>{const id=game.activeTeam[role],e=ENGINEERS.find(x=>x.id===id);return <View key={role} style={S.row}><Text style={S.label}>{role}</Text><Text style={S.sub}>{e?e.name:'Unassigned'}</Text></View>;})}<Btn title="ASSIGN BEST TEAM" kind="green" onPress={()=>{useGameStore.getState().assignBest();notify('Best available engineers assigned');}}/></Card>
        <Card><Text style={S.eyebrow}>RECRUITMENT</Text><Text style={S.title}>Engineer Hiring</Text><Text style={S.sub}>Free rewarded pulls refresh daily. Duplicates raise stars; pulls beyond 5 stars become Wildcard Shards.</Text><View style={S.row}><Btn title={`FREE HIRE · ${game.dailyEngineerPulls}/3`} kind="green" disabled={game.dailyEngineerPulls>=3} onPress={()=>void reward('engineer')}/><Btn title="HIRE · 6 GEMS" disabled={game.gems<6} onPress={()=>{setReveal(useGameStore.getState().pullEngineer(6));setModal('reveal');}}/></View><Text style={S.tiny}>Wildcard Shards: {game.wildcardShards}</Text></Card>
        <View style={S.grid}>{ENGINEERS.map(e=>{const stars=game.engineerStars[e.id]||0;return <View key={e.id} style={[S.smallCard,{width:'31.5%',opacity:stars?1:.48}]}><Text style={{fontSize:23}}>{stars?'♙':'🔒'}</Text><Text style={S.label}>{stars?e.name:'Not received'}</Text><Text style={S.tiny}>{e.rarity} · {stars}/5★</Text></View>;})}</View>
      </>:<><Card><Text style={S.eyebrow}>TOTAL BOOST</Text><Text style={S.title}>{Math.round(EQUIPMENT.filter(e=>game.equipmentIds.includes(e.id)).reduce((s,e)=>s+e.boost,0)*100)}% equipment boost</Text><Text style={S.sub}>Owned tools stack passively across all facilities.</Text><Btn title={`FREE CRATE · ${game.dailyEquipmentPulls}/2`} kind="green" disabled={game.dailyEquipmentPulls>=2} onPress={()=>void reward('equipment')}/><Btn title="OPEN CRATE · 3 GEMS" disabled={game.gems<3} onPress={()=>{setReveal(useGameStore.getState().pullEquipment(3));setModal('reveal');}}/></Card>
        <Segments items={['Bench','Factory','RF/Power','Fab']} value={category} onChange={setCategory}/><View style={S.grid}>{EQUIPMENT.filter(e=>e.category===category).map(e=><View key={e.id} style={[S.smallCard,{width:'31.5%',opacity:game.equipmentIds.includes(e.id)?1:.45}]}><Text style={{fontSize:22}}>{game.equipmentIds.includes(e.id)?'⚙':'🔒'}</Text><Text style={S.label}>{e.name}</Text><Text style={S.good}>{game.equipmentIds.includes(e.id)?`+ ${Math.round(e.boost*100)}% boost`:'Not received'}</Text></View>)}</View></>}
    </ScrollView>;
  };
  const shop=()=> <ScrollView contentContainerStyle={S.content}><Text style={S.title}>Shop</Text><Card><Text style={S.eyebrow}>FEATURED OFFERS · MOCK MODE</Text>{SHOP_OFFERS.map(o=><View key={o.id} style={{gap:6}}><View style={S.row}><View style={{flex:1}}><Text style={S.label}>{o.title}</Text><Text style={S.sub}>{o.detail}</Text></View><Text style={S.good}>{o.price}</Text></View><Btn title="TEST PURCHASE" onPress={()=>purchase(o.id,o.title)}/></View>)}</Card>
    <Card><Text style={S.eyebrow}>SILICON CORES</Text><View style={S.row}><Text style={S.label}>Daily free pack · 5 Gems</Text><Btn title={`FREE · ${game.dailyGemClaims}/3`} kind="green" disabled={game.dailyGemClaims>=3} onPress={()=>void reward('gem')}/></View>{[[50,215],[125,429]].map(([n,p])=><View key={n} style={S.row}><Text style={S.label}>{n} Gems · ₱{p}.00</Text><Btn title="TEST" onPress={()=>purchase(`gems-${n}`,`${n} Gems`)}/></View>)}</Card>
    <Card><Text style={S.eyebrow}>CREDIT BUNDLES</Text>{[[10000,'Workshop Starter'],[60000,'Factory Crate'],[280000,'Fab Capital']].map(([n,label])=><View key={label} style={S.row}><Text style={S.label}>{label}</Text><Btn title={`TEST · +${compact(Number(n))}`} onPress={()=>purchase(`coins-${n}`,String(label))}/></View>)}</Card></ScrollView>;

  const content=loadError
    ? <View style={[S.content,{flex:1,justifyContent:'center'}]}><Card>
        <Text style={S.title}>Saved progress needs recovery</Text>
        <Text style={S.sub}>{loadError}</Text>
        <Text style={S.sub}>The game has paused its simulation and autosave so the original files are not overwritten. Choose reset only if you accept losing the unreadable local save and its recovery copy.</Text>
        <Btn title="RESET SAVE AND START OVER" onPress={()=>Alert.alert('Start a new game?','This deletes the unreadable local save and its recovery copy. This action cannot be undone.',[{text:'Cancel',style:'cancel'},{text:'Reset save',style:'destructive',onPress:()=>void useGameStore.getState().reset()}])}/>
      </Card></View>
    : tab==='floor'?floor():tab==='facilities'?facilities():tab==='rd'?research():tab==='team'?team():shop();
  return <SafeAreaView style={S.root} edges={['top','left','right']}><StatusBar barStyle="dark-content" backgroundColor={C.canvas}/><View style={S.shell}>
    <View style={S.header}>
      <View style={S.row}><View style={{flexDirection:'row',gap:6,flex:1}}><View style={S.pill}><Text>🪙</Text><Text style={S.pillText}>{compact(game.credits)}</Text></View><View style={S.pill}><Text>💎</Text><Text style={S.pillText}>{compact(game.gems)}</Text></View></View><Pressable style={S.icon} onPress={()=>setModal('tasks')}><Text>▤</Text></Pressable><Pressable style={S.icon} onPress={()=>setModal('settings')}><Text>⚙</Text></Pressable></View>
      <Pressable style={S.card} onPress={()=>setModal('profile')}><View style={S.row}><Text style={S.label}>Lv. {game.careerLevel} · {rankForLevel(game.careerLevel)}</Text><Text style={S.tiny}>{game.prestigeCount?PROCESS_NODES[Math.min(game.prestigeCount,PROCESS_NODES.length-1)]:'CAREER XP'}</Text></View><Meter value={game.careerXp} max={xpForNextLevel(game.careerLevel)}/></Pressable>
    </View>
    <View style={{flex:1}}>{hydrated?content:<View style={{flex:1,alignItems:'center',justifyContent:'center'}}><ActivityIndicator color={C.blue}/><Text style={S.sub}>Opening your workshop…</Text></View>}</View>
    <View style={S.dock}>{TABS.map(t=><Pressable key={t.id} onPress={()=>setTab(t.id)} style={[S.tab,tab===t.id&&S.tabActive]}><Text style={S.tabIcon}>{t.icon}</Text><Text style={[S.tabText,tab===t.id&&{color:C.blue}]}>{t.label}</Text></Pressable>)}</View>
    {!!notice&&<View style={{position:'absolute',bottom:72,alignSelf:'center',backgroundColor:C.ink,paddingHorizontal:16,paddingVertical:10,borderRadius:20}}><Text style={{color:'#fff',fontWeight:'800',fontSize:11}}>{notice}</Text></View>}
    <GameSheet modal={modal} setModal={setModal} game={game} offline={offline} reveal={reveal} notify={notify} adSeconds={adSeconds} cancelAd={()=>{cancelled.current=true;}}/>
  </View></SafeAreaView>;
}

function GameSheet({modal,setModal,game,offline,reveal,notify,adSeconds,cancelAd}:{modal:string|null;setModal:React.Dispatch<React.SetStateAction<string|null>>;game:GameState;offline:number;reveal:string;notify:(v:string)=>void;adSeconds:number;cancelAd:()=>void}){
  const [subtab,setSubtab]=useState('TASKS');const close=()=>setModal(null),store=useGameStore.getState();
  const claim=!!game.lastDailyClaimAt&&new Date(game.lastDailyClaimAt).toDateString()===new Date().toDateString();
  const expectedStreak=claim?game.dailyRewardStreak:(game.lastDailyClaimAt&&new Date(game.lastDailyClaimAt).toDateString()===new Date(Date.now()-86400000).toDateString()?game.dailyRewardStreak+1:1);
  const progress=(id:string)=>id==='dispatch'?game.dailyDispatches:id==='inspect'?game.dailyBoardsInspected:id==='play'?Math.floor(game.dailyPlaySeconds/60):id==='upgrade'?game.dailyUpgradeCount:id==='research'?game.dailyResearchCount:game.dailyCollectionCount;
  const body=()=>{
    if(modal==='offline')return <><Text style={S.title}>Welcome back, Engineer!</Text><Card><Text style={S.eyebrow}>OFFLINE PRODUCTION</Text><Text style={{fontSize:28,fontWeight:'900',color:C.greenDeep}}>+{peso(offline)}</Text><Text style={S.sub}>Your facilities continued producing. Offline time is capped by your Patent Tree.</Text></Card><Btn title={`CLAIM ${peso(offline)}`} kind="green" onPress={()=>{store.setOfflineClaimed();close();}}/></>;
    if(modal==='ad')return <><Text style={S.title}>Reward countdown</Text><Text style={S.sub}>Mock rewarded-ad mode. No video or internet connection is needed.</Text><View style={{padding:20,alignItems:'center'}}><ActivityIndicator color={C.blue}/><Text style={S.label}>Reward in {adSeconds}s</Text></View><Btn title="CANCEL" kind="soft" onPress={()=>{cancelAd();close();}}/></>;
    if(modal==='reveal')return <><Text style={S.title}>Collection unlocked!</Text><Card style={{alignItems:'center',padding:24}}><Text style={{fontSize:44}}>✨</Text><Text style={S.title}>{reveal}</Text><Text style={S.sub}>Added to your collection. Duplicate engineer pulls progress star rank.</Text></Card><Btn title="CONTINUE" onPress={close}/></>;
    if(modal==='profile')return <><Text style={S.title}>Career Profile</Text><Card><Text style={S.eyebrow}>CURRENT RANK</Text><Text style={S.title}>Lv. {game.careerLevel} · {rankForLevel(game.careerLevel)}</Text><Meter value={game.careerXp} max={xpForNextLevel(game.careerLevel)}/><Text style={S.sub}>{compact(game.careerXp)} / {compact(xpForNextLevel(game.careerLevel))} XP</Text><View style={S.row}><Text style={S.label}>Process Node</Text><Text style={S.good}>{PROCESS_NODES[Math.min(game.prestigeCount,PROCESS_NODES.length-1)]}</Text></View><View style={S.row}><Text style={S.label}>Patent Credits</Text><Text style={S.good}>{game.patentCredits}</Text></View><Text style={S.sub}>Lifetime run credits: {compact(game.runLifetimeCredits)}</Text></Card><Card><Text style={S.eyebrow}>LIFETIME STATISTICS</Text><View style={S.row}><Text style={S.sub}>Batch dispatches</Text><Text style={S.label}>{compact(game.totalDispatches)}</Text></View><View style={S.row}><Text style={S.sub}>Boards inspected</Text><Text style={S.label}>{compact(game.boardsInspected)}</Text></View><View style={S.row}><Text style={S.sub}>Upgrade levels purchased</Text><Text style={S.label}>{compact(game.totalUpgradesPurchased)}</Text></View><View style={S.row}><Text style={S.sub}>R&D levels researched</Text><Text style={S.label}>{compact(game.totalResearchPurchased)}</Text></View><View style={S.row}><Text style={S.sub}>Facility unlocks</Text><Text style={S.label}>{compact(game.totalFacilityUnlocks)}</Text></View><View style={S.row}><Text style={S.sub}>Active play time</Text><Text style={S.label}>{Math.floor(game.totalPlaySeconds/3600)}h {Math.floor(game.totalPlaySeconds%3600/60)}m</Text></View></Card><Text style={S.label}>PATENT TREE</Text>{PATENT_NODES.map(n=><Card key={n.id}><View style={S.row}><View style={{flex:1}}><Text style={S.label}>{n.name}</Text><Text style={S.sub}>{n.detail}</Text></View><Btn title={game.patentNodes.includes(n.id)?'OWNED':'1 PATENT'} kind="soft" disabled={game.patentNodes.includes(n.id)||game.patentCredits<1} onPress={()=>{store.replace({...store.game,patentCredits:store.game.patentCredits-1,patentNodes:[...store.game.patentNodes,n.id]});notify(`${n.name} unlocked`);}}/></View></Card>)}<Btn title="TAPE-OUT" kind="green" disabled={game.runLifetimeCredits<PRESTIGE_THRESHOLD*Math.pow(2.5,game.prestigeCount)} onPress={()=>setModal('tapeout')}/><Btn title="CLOSE" kind="soft" onPress={close}/></>;
    if(modal==='tapeout'){const threshold=PRESTIGE_THRESHOLD*Math.pow(2.5,game.prestigeCount),patents=Math.max(1,Math.floor(Math.pow(game.runLifetimeCredits/threshold,.4)));return <><Text style={S.title}>Confirm Tape-Out</Text><Card><Text style={S.eyebrow}>PROCESS NODE</Text><Text style={S.title}>{PROCESS_NODES[Math.min(game.prestigeCount,PROCESS_NODES.length-1)]} → {PROCESS_NODES[Math.min(game.prestigeCount+1,PROCESS_NODES.length-1)]}</Text><Text style={S.label}>Will reset</Text><Text style={S.sub}>Credits, facility unlocks, station upgrades and basic R&D.</Text><Text style={S.label}>Will keep</Text><Text style={S.sub}>Career XP, gems, team, equipment, perks, patents and Patent Tree.</Text><Text style={{fontSize:24,color:C.cyan,fontWeight:'900'}}>+{patents} Patent Credits</Text></Card><Btn title="CONFIRM TAPE-OUT" kind="green" onPress={()=>{const n=store.tapeOut();close();notify(`Tape-Out complete · +${n} patents`);}}/><Btn title="CANCEL" kind="soft" onPress={()=>setModal('profile')}/></>;}
    if(modal==='tasks')return <><View style={S.row}><Text style={S.title}>Tasks & Rewards</Text><Btn title="×" kind="soft" onPress={close}/></View><Segments items={['TASKS','DAILY REWARDS']} value={subtab} onChange={setSubtab}/>{subtab==='TASKS'?<ScrollView style={{maxHeight:400}} contentContainerStyle={{gap:8}}>{DAILY_TASKS.map(t=>{const p=progress(t.id),done=p>=t.target,got=game.tasksClaimed.includes(t.id);return <Card key={t.id}><View style={S.row}><View style={{flex:1}}><Text style={S.label}>{t.title}</Text><Text style={S.tiny}>{Math.min(p,t.target)} / {t.target}</Text></View><Text style={S.good}>+{t.reward} 💎</Text></View><Meter value={p} max={t.target} color={done?C.green:C.blue}/><Btn title={got?'CLAIMED':done?'CLAIM':'IN PROGRESS'} kind={done?'green':'soft'} disabled={!done||got} onPress={()=>notify(useGameStore.getState().claimTask(t.id)?'Task reward claimed':'Task is not ready or was already claimed')}/></Card>;})}<Text style={S.tiny}>Active minutes and dispatches count only during live play.</Text></ScrollView>:<>
<Card><Text style={S.eyebrow}>STREAK MILESTONES</Text><View style={S.grid}>{[{day:7,gems:5},{day:15,gems:10},{day:30,gems:30}].map(item=><View key={item.day} style={[S.smallCard,{width:'31.5%'}]}><Text style={S.eyebrow}>DAY {item.day}</Text><Text style={S.title}>💎 {item.gems}</Text><Text style={S.tiny}>{game.dailyRewardStreak>=item.day?'CLAIMED':expectedStreak>=item.day?'UP NEXT':'SOON'}</Text></View>)}</View></Card>
<View style={S.grid}>{[1,2,3,4,5,6].map(day=>{const gems=[1,1,2,2,3,3][day-1],done=game.dailyRewardStreak>=day,next=expectedStreak===day;return <View key={day} style={[S.smallCard,{width:'31.5%',borderColor:next?C.blue:C.line,backgroundColor:next?C.paleBlue:'#fff'}]}><Text style={S.eyebrow}>DAY {day}</Text><Text style={S.title}>💎 {gems}</Text><Text style={done?S.good:S.tiny}>{done?'✓ CLAIMED':next?'NEXT':'SOON'}</Text></View>;})}</View>
<Card><Text style={S.eyebrow}>DAY 7 BONUS</Text><View style={S.row}><View style={{flex:1}}><Text style={S.title}>Workshop Supply Crate</Text><Text style={S.sub}>A larger milestone reward for a seven-day streak.</Text></View><Text style={{fontSize:25}}>🎁</Text></View><Text style={S.good}>+5 Silicon Cores</Text></Card>
<Btn title={claim?'CLAIMED TODAY':`CLAIM DAY ${expectedStreak} REWARD`} kind="green" disabled={claim} onPress={()=>{store.claimDaily();notify('Daily reward claimed');}}/>
</>}</>;
    if(modal==='settings')return <><Text style={S.title}>Settings</Text>{(['music','sounds'] as const).map(key=><Card key={key}><View style={S.row}><Text style={S.label}>{key.toUpperCase()}</Text><Text style={S.good}>{game.settings[key]}%</Text></View><View style={S.row}>{[0,25,50,75,100].map(n=><Pressable key={n} onPress={()=>store.updateSettings({[key]:n})} style={{flex:1,height:7,backgroundColor:game.settings[key]>=n?C.blue:'#DCE5EE',borderRadius:8}}/>)}</View></Card>)}{(['mute','haptics','unitPaths'] as const).map(key=><Pressable key={key} onPress={()=>store.updateSettings({[key]:!game.settings[key]})} style={[S.card,S.row]}><Text style={S.label}>{key==='unitPaths'?'UNIT PATHS':key.toUpperCase()}</Text><Text style={S.good}>{game.settings[key]?'ON':'OFF'}</Text></Pressable>)}<Text style={S.eyebrow}>SAVE DATA</Text><Btn title="EXPORT SAVE (JSON)" kind="soft" onPress={()=>void exportSave(game).then(()=>notify('Export sheet opened'))}/><Btn title="IMPORT SAVE" kind="soft" onPress={async()=>{try{const imported=await importSave();if(imported){store.replace(imported);notify('Save imported successfully');}}catch{Alert.alert('Import rejected','This save is invalid or unsupported. Your current progress was not changed.');}}}/><Btn title="RESTORE PURCHASES" kind="soft" onPress={async()=>{await billing.restorePurchases();notify('No real purchases in mock mode');}}/><Btn title="RESET PROGRESS" onPress={()=>Alert.alert('Reset save?','All locally saved progress will be deleted.',[{text:'Cancel',style:'cancel'},{text:'Reset',style:'destructive',onPress:()=>{void store.reset();close();}}])}/><Text style={S.tiny}>Bench to Fab · v{CONTENT_VERSION} · Local-only save</Text><Btn title="WHAT'S NEW" kind="soft" onPress={()=>setModal('whatsnew')}/><Btn title="PRIVACY POLICY" kind="soft" onPress={()=>Alert.alert('Privacy','Progress is stored locally. Ads and billing are simulated in this build.')}/><Btn title="CLOSE" kind="soft" onPress={close}/></>;
    if(modal==='whatsnew')return <><Text style={S.title}>What’s New · v{CONTENT_VERSION}</Text><Text style={S.sub}>Build your career from a home repair bench toward advanced electronics manufacturing. Your progress is saved on this device.</Text><Btn title="LET'S BUILD" onPress={()=>{store.replace({...game,lastSeenContentVersion:CONTENT_VERSION});close();}}/></>;
    return <><Text style={S.title}>Bench to Fab</Text><Btn title="CLOSE" onPress={close}/></>;
  };
  if(!modal)return null;
  return <Modal visible transparent animationType="slide" onRequestClose={close}><View style={S.modalBg}><View style={S.modal}><View style={{height:4,width:40,borderRadius:5,backgroundColor:'#C7D4E1',alignSelf:'center'}}/><ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{gap:10,paddingBottom:14}}>{body()}</ScrollView></View></View></Modal>;
}
