import React, { useEffect, useRef, useState } from 'react';
import { Animated, Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { ARTWORK } from '../../assets/artwork';
import { COLORS } from '../../lib/config';
import { ENGINEERS } from '../../data/engineers';
import { peso } from '../../engine/format';
import { deriveStats, QUEUE_LIMIT, SIDE_ROOMS, STATION_NAMES, STATION_PAY } from '../../engine/flow/config';
import type { FlowSummary, FlowUnit, PayoutSource } from '../../engine/flow/types';
import type { GameState } from '../../types/game';

const DOTS = [COLORS.blue, COLORS.teal, COLORS.violet, COLORS.amber, COLORS.greenDeep];
const nativeDriver = Platform.OS !== 'web';
const ROLES = ['Diagnostics', 'Supply', 'Lead', 'QA'] as const;

function Dot({ unit, size = 14 }: { unit: FlowUnit; size?: number }) {
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: DOTS[unit.id % DOTS.length], borderWidth: 2, borderColor: '#fff' }} />;
}

/** A transfer belt. Each marker's position comes from the engine's remaining travel time. */
function Belt({ units, travelSeconds, reduceMotion }: { units: FlowUnit[]; travelSeconds: number; reduceMotion: boolean }) {
  const [width, setWidth] = useState(0);
  return <View style={S.belt} onLayout={event => setWidth(event.nativeEvent.layout.width)}>
    {width > 0 && units.map(unit => <Mover key={unit.id} unit={unit} reduceMotion={reduceMotion}
      x={(width - 14) * Math.min(1, Math.max(0, 1 - unit.travel / travelSeconds))} />)}
  </View>;
}
function Mover({ unit, x, reduceMotion }: { unit: FlowUnit; x: number; reduceMotion: boolean }) {
  const position = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduceMotion) { position.setValue(x); return; }
    const animation = Animated.timing(position, { toValue: x, duration: 450, useNativeDriver: nativeDriver });
    animation.start();
    return () => animation.stop();
  }, [x, reduceMotion, position]);
  return <Animated.View style={{ position: 'absolute', top: 2, transform: [{ translateX: position }] }}><Dot unit={unit} /></Animated.View>;
}

/** The floating +amount for a station, replayed whenever a new tick pays it. */
function Pay({ summary, source, reduceMotion }: { summary: FlowSummary | null; source: PayoutSource; reduceMotion: boolean }) {
  const progress = useRef(new Animated.Value(1)).current;
  const [amount, setAmount] = useState(0);
  useEffect(() => {
    const value = summary?.payouts[source];
    if (!value) return;
    setAmount(value);
    progress.setValue(0);
    const animation = Animated.timing(progress, { toValue: 1, duration: 900, useNativeDriver: nativeDriver });
    animation.start();
    return () => animation.stop();
  }, [summary, source, progress]);
  if (!amount) return null;
  return <Animated.Text pointerEvents="none" style={[S.pay, {
    opacity: progress.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1, 0] }),
    transform: [{ translateY: reduceMotion ? 0 : progress.interpolate({ inputRange: [0, 1], outputRange: [0, -18] }) }]
  }]}>+{amount < 100 ? amount.toFixed(1) : peso(amount)}</Animated.Text>;
}

function Queue({ units, label }: { units: FlowUnit[]; label: string }) {
  return <View style={S.queue} accessibilityLabel={`${label}: ${units.length} waiting`}>
    <Text style={[S.small, units.length >= QUEUE_LIMIT * 0.75 && { color: COLORS.red }]}>{label} · {units.length}{units.length >= QUEUE_LIMIT ? ' · FULL' : ''}</Text>
    <View style={S.dots}>{units.map(unit => <Dot key={unit.id} unit={unit} />)}</View>
  </View>;
}

type Props = {
  game: GameState; summary: FlowSummary | null; intakeLabel: string; sector: number;
  reduceMotion: boolean; onUnlockRoom: (id: string) => void;
};

export function ProductionMap({ game, summary, intakeLabel, sector, reduceMotion, onUnlockRoom }: Props) {
  const now = game.flow?.at ?? Date.now();
  const stats = deriveStats(game, now);
  const units = game.flow?.units ?? [];
  const at = (stage: FlowUnit['stage']) => units.filter(unit => unit.stage === stage);
  const moving = (stage: FlowUnit['stage']) => at(stage).filter(unit => unit.travel > 0);
  const queued = (stage: FlowUnit['stage']) => at(stage).filter(unit => unit.travel === 0);
  const load = game.flow?.truckLoad ?? 0;
  const away = game.flow?.truckAway ?? 0;

  const station = (index: 0 | 1 | 2 | 3) => {
    const stage = (index === 3 ? 'gate' : `s${index}`) as FlowUnit['stage'];
    const source = stage as PayoutSource;
    const busy = at(stage);
    const engineer = ENGINEERS.find(item => item.id === game.activeTeam[ROLES[index]] && game.engineerIds.includes(item.id));
    const art = engineer ? ARTWORK.engineers[engineer.id] : ARTWORK.roles[ROLES[index]];
    return <View style={S.station}>
      <View style={S.row}>
        <Image source={art} style={S.avatar} resizeMode="contain" />
        <View style={{ flex: 1 }}>
          <Text style={S.name}>{STATION_NAMES[index]}</Text>
          <Text style={S.small}>{stats.seconds[index].toFixed(1)}s · {busy.length}/{stats.slots[index]} slots · {Math.round(STATION_PAY[index] * 100)}% pay</Text>
        </View>
        <Pay summary={summary} source={source} reduceMotion={reduceMotion} />
      </View>
      <View style={S.dots}>{Array.from({ length: stats.slots[index] }, (_, slot) => {
        const unit = busy[slot];
        const done = unit ? 1 - Math.min(1, unit.work / stats.seconds[index]) : 0;
        return <View key={slot} style={S.slot}>
          <View style={[S.fill, { height: `${done * 100}%` }]} />
          {unit && <Dot unit={unit} />}
        </View>;
      })}</View>
    </View>;
  };

  return <View style={S.map}>
    <Image source={ARTWORK.floors[sector] || ARTWORK.floors[1]} style={S.floor} resizeMode="cover" />
    <Text style={S.heading}>ENTRANCE · {intakeLabel}</Text>
    <Belt units={moving('q0')} travelSeconds={stats.travelSeconds} reduceMotion={reduceMotion} />
    <Queue units={queued('q0')} label="INTAKE QUEUE" />
    {station(0)}
    <Belt units={moving('q1')} travelSeconds={stats.travelSeconds} reduceMotion={reduceMotion} />
    <Queue units={queued('q1')} label="REWORK QUEUE" />
    {station(1)}
    <Belt units={moving('q2')} travelSeconds={stats.travelSeconds} reduceMotion={reduceMotion} />
    <Queue units={queued('q2')} label="CHECKPOINT QUEUE" />
    {station(2)}

    <Text style={S.heading}>SIDE ROOMS · optional specialist services</Text>
    <View style={S.rooms}>{SIDE_ROOMS.map((room, index) => {
      const config = stats.rooms[index];
      const inside = at('room').filter(unit => unit.room === index);
      return <Pressable key={room.id} disabled={config.open || game.credits < room.price} onPress={() => onUnlockRoom(room.id)}
        accessibilityRole="button" accessibilityLabel={config.open ? room.name : `Unlock ${room.name} for ${peso(room.price)}`}
        style={[S.room, !config.open && S.locked]}>
        <Image source={ARTWORK.equipment[room.equipmentId]} style={[S.roomArt, !config.open && { opacity: 0.35 }]} resizeMode="contain" />
        {!config.open && <Image source={ARTWORK.ui.iconLock} style={S.lock} resizeMode="contain" />}
        <Text style={[S.small, { textAlign: 'center' }]}>{room.name}</Text>
        {config.open ? <><View style={S.dots}>{inside.map(unit => <Dot key={unit.id} unit={unit} />)}</View><Text style={S.small}>{inside.length}/{config.slots}</Text></>
          : <Text style={S.price}>{peso(room.price)}</Text>}
        <Pay summary={summary} source={`room${index}` as PayoutSource} reduceMotion={reduceMotion} />
      </Pressable>;
    })}</View>

    <Belt units={moving('wait')} travelSeconds={stats.travelSeconds} reduceMotion={reduceMotion} />
    <View style={S.station}>
      <Text style={S.name}>WAITING AREA · {at('wait').length}/{stats.waitingSlots}</Text>
      <View style={S.dots}>{Array.from({ length: stats.waitingSlots }, (_, slot) => {
        const unit = queued('wait')[slot];
        return <View key={slot} style={S.seat}>{unit && <Dot unit={unit} />}</View>;
      })}</View>
    </View>
    {station(3)}
    <View style={S.station}>
      <View style={S.row}>
        <Text style={[S.name, { flex: 1 }]}>BATCH TRANSPORT · {away > 0 ? `next truck in ${Math.ceil(away)}s` : `${load}/${stats.truckSlots}`}</Text>
        <Pay summary={summary} source="truck" reduceMotion={reduceMotion} />
      </View>
      <View style={[S.truck, away > 0 && { opacity: 0.3 }]}>
        <View style={S.cargo}>{Array.from({ length: stats.truckSlots }, (_, slot) =>
          <View key={slot} style={[S.crate, slot < load && { backgroundColor: COLORS.greenDeep }]} />)}</View>
        <View style={S.cab} />
      </View>
    </View>
  </View>;
}

const S = StyleSheet.create({
  map: { gap: 6 },
  floor: { width: '100%', height: undefined, aspectRatio: 4, borderRadius: 10 },
  heading: { fontSize: 10, fontWeight: '900', color: COLORS.muted, letterSpacing: 0.5, marginTop: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  belt: { height: 18, borderRadius: 9, backgroundColor: '#C3D4EA', overflow: 'hidden' },
  queue: { minHeight: 40, borderRadius: 12, borderWidth: 1, borderStyle: 'dashed', borderColor: '#AFC3DB', padding: 7, gap: 5 },
  dots: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  station: { backgroundColor: '#fff', borderWidth: 1, borderColor: COLORS.line, borderRadius: 14, padding: 9, gap: 7 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.paleBlue },
  name: { fontSize: 12, fontWeight: '900', color: COLORS.ink },
  small: { fontSize: 9, fontWeight: '800', color: COLORS.muted },
  slot: { width: 26, height: 26, borderRadius: 7, backgroundColor: COLORS.paleBlue, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  fill: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#BFD8FA' },
  seat: { width: 20, height: 20, borderRadius: 5, backgroundColor: COLORS.paleBlue, alignItems: 'center', justifyContent: 'center' },
  rooms: { flexDirection: 'row', gap: 6 },
  room: { flex: 1, backgroundColor: '#fff', borderWidth: 1, borderColor: COLORS.line, borderRadius: 12, padding: 6, alignItems: 'center', gap: 4 },
  locked: { backgroundColor: '#E9EEF4' },
  roomArt: { width: 46, height: 46 },
  lock: { position: 'absolute', top: 16, width: 26, height: 26 },
  price: { fontSize: 11, fontWeight: '900', color: COLORS.blue },
  pay: { fontSize: 12, fontWeight: '900', color: COLORS.greenDeep },
  truck: { flexDirection: 'row', alignItems: 'flex-end', gap: 4 },
  cargo: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 3, padding: 6, minHeight: 30, borderRadius: 7, backgroundColor: COLORS.paleBlue, borderWidth: 2, borderColor: COLORS.ink },
  crate: { width: 12, height: 12, borderRadius: 3, backgroundColor: '#fff' },
  cab: { width: 30, height: 26, borderTopRightRadius: 12, backgroundColor: COLORS.blue, borderWidth: 2, borderColor: COLORS.ink }
});
