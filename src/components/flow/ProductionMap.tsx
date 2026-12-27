import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { ARTWORK } from '../../assets/artwork';
import { COLORS } from '../../lib/config';
import { ENGINEERS } from '../../data/engineers';
import { peso } from '../../engine/format';
import { deriveStats, QUEUE_LIMIT, SIDE_ROOMS, STATION_NAMES, STATION_PAY } from '../../engine/flow/config';
import type { FlowSummary, FlowUnit, PayoutSource } from '../../engine/flow/types';
import type { GameState } from '../../types/game';

const DOTS = [COLORS.blue, COLORS.teal, COLORS.violet, COLORS.amber, COLORS.greenDeep];
const nativeDriver = Platform.OS !== 'web';
const MAX_PLAN_WIDTH = 480;
const ROLES = ['Diagnostics', 'Supply', 'Lead', 'QA'] as const;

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

/*
 * The workshop floor plan: one building seen from above, drawn on a 360 x 560 design grid that
 * is scaled to the screen. The engine decides what each unit is doing; this decides where it stands.
 */
const PLAN_W = 360;
const PLAN_H = 560;
const DOT = 13;
const STEP_MS = 500;
/** Below this scale the labels stop being readable, so the plan scrolls instead. */
const MIN_SCALE = 0.8;

type Point = { x: number; y: number };
/** The main walkway from the entrance, and the cross aisles that lead off it. */
const CORRIDOR = 190;
const AISLES = [104, 212, 320, 352];
const aisleFor = (y: number) => y < 120 ? AISLES[0] : y < 228 ? AISLES[1] : y < 338 ? AISLES[2] : AISLES[3];

/** Workbench bays in station order. `queue` is where the line beside each table starts. */
const BENCHES = [
  { table: { x: 58, y: 52 }, queue: { x: 20, y: 104 }, equipmentId: 'dmm' },
  { table: { x: 58, y: 160 }, queue: { x: 20, y: 212 }, equipmentId: 'hot-air' },
  { table: { x: 58, y: 268 }, queue: { x: 20, y: 320 }, equipmentId: 'oscilloscope' }
];
const TABLE_W = 110;
const TABLE_H = 28;
const GATE = { x: 238, y: 394 };
const DOOR: Point = { x: CORRIDOR, y: 10 };
const ROOM_X = 222;
const roomY = (index: number) => 22 + index * 108;

/** Seats alternate along the far and near sides of a table. */
function seat(table: Point, slot: number): Point {
  return { x: table.x + 14 + Math.floor(slot / 2) * 27, y: slot % 2 ? table.y + TABLE_H + 10 : table.y - 10 };
}
const line = (origin: Point, index: number, columns: number, dx: number, dy: number): Point =>
  ({ x: origin.x + (index % columns) * dx, y: origin.y + Math.floor(index / columns) * dy });

/** Where every unit should stand once it has arrived. */
function destinations(units: FlowUnit[]): Map<number, Point> {
  const seen: Record<string, number> = {};
  const result = new Map<number, Point>();
  for (const unit of units) {
    const key = unit.stage === 'room' ? `room${unit.room}` : unit.stage;
    const index = seen[key] || 0;
    seen[key] = index + 1;
    if (unit.stage === 'q0' || unit.stage === 'q1' || unit.stage === 'q2') result.set(unit.id, line(BENCHES[Number(unit.stage[1])].queue, index, 12, 11.5, 11));
    else if (unit.stage === 's0' || unit.stage === 's1' || unit.stage === 's2') result.set(unit.id, seat(BENCHES[Number(unit.stage[1])].table, index));
    else if (unit.stage === 'room') result.set(unit.id, { x: ROOM_X + 24 + index * 19, y: roomY(unit.room) + 80 });
    else if (unit.stage === 'wait') result.set(unit.id, line({ x: 24, y: 386 }, index, 10, 16, 16));
    else result.set(unit.id, seat(GATE, index));
  }
  return result;
}

/** Walks out to the nearest aisle, along the corridor, then in to the destination. */
function alongAisle(from: Point, to: Point, progress: number): Point {
  const leave = aisleFor(from.y);
  const arrive = aisleFor(to.y);
  const stops: Point[] = [from, { x: from.x, y: leave },
    ...(leave === arrive ? [] : [{ x: CORRIDOR, y: leave }, { x: CORRIDOR, y: arrive }]),
    { x: to.x, y: arrive }, to];
  const lengths = stops.slice(1).map((stop, i) => Math.abs(stop.x - stops[i].x) + Math.abs(stop.y - stops[i].y));
  let left = lengths.reduce((sum, length) => sum + length, 0) * progress;
  for (let i = 0; i < lengths.length; i += 1) {
    if (left <= lengths[i] && lengths[i] > 0) {
      const part = left / lengths[i];
      return { x: stops[i].x + (stops[i + 1].x - stops[i].x) * part, y: stops[i].y + (stops[i + 1].y - stops[i].y) * part };
    }
    left -= lengths[i];
  }
  return to;
}

function Walker({ unit, x, y, size, served, reduceMotion }: { unit: FlowUnit; x: number; y: number; size: number; served?: number; reduceMotion: boolean }) {
  // Newcomers start at the door.
  const position = useRef(new Animated.ValueXY(reduceMotion || unit.stage !== 'q0' ? { x, y } : { x: DOOR.x * (size / DOT), y: DOOR.y * (size / DOT) })).current;
  useEffect(() => {
    if (reduceMotion) { position.setValue({ x, y }); return; }
    const animation = Animated.timing(position, { toValue: { x, y }, duration: STEP_MS, easing: Easing.linear, useNativeDriver: nativeDriver });
    animation.start();
    return () => animation.stop();
  }, [x, y, reduceMotion, position]);
  return <Animated.View pointerEvents="none" style={{
    position: 'absolute', left: -size / 2, top: -size / 2, width: size, height: size, borderRadius: size / 2,
    backgroundColor: DOTS[unit.id % DOTS.length], borderWidth: 2, borderColor: '#fff', zIndex: 3,
    transform: position.getTranslateTransform()
  }}>
    {served !== undefined && <View style={{
      position: 'absolute', left: -5, top: -5, right: -5, bottom: -5, borderRadius: size, borderWidth: 2,
      borderTopColor: served > 0 ? COLORS.blue : '#D5E2F1', borderRightColor: served >= 0.25 ? COLORS.blue : '#D5E2F1',
      borderBottomColor: served >= 0.5 ? COLORS.blue : '#D5E2F1', borderLeftColor: served >= 0.75 ? COLORS.blue : '#D5E2F1'
    }} />}
  </Animated.View>;
}

type Props = {
  game: GameState; summary: FlowSummary | null; intakeLabel: string; sector: number;
  reduceMotion: boolean; viewHeight: number; onUnlockRoom: (id: string) => void;
};

export function ProductionMap({ game, summary, intakeLabel, sector, reduceMotion, viewHeight, onUnlockRoom }: Props) {
  const [width, setWidth] = useState(0);
  const now = game.flow?.at ?? Date.now();
  const stats = deriveStats(game, now);
  const units = game.flow?.units ?? [];
  const count = (stage: FlowUnit['stage']) => units.filter(unit => unit.stage === stage).length;
  const load = game.flow?.truckLoad ?? 0;
  const away = game.flow?.truckAway ?? 0;
  // Fit the whole building into the space above the upgrades when that stays readable.
  const k = Math.min(width / PLAN_W, Math.max(MIN_SCALE, (viewHeight || Infinity) / PLAN_H));
  const box = (x: number, y: number, w: number, h: number) => ({ position: 'absolute' as const, left: x * k, top: y * k, width: w * k, height: h * k });
  const text = (size: number) => ({ fontSize: size * k });

  // Remember where each walk began so a unit takes the aisle instead of cutting across tables.
  const trips = useRef(new Map<number, { stage: string; from: Point; at: Point }>());
  const targets = destinations(units);
  const next = new Map<number, { stage: string; from: Point; at: Point }>();
  const positions = units.map(unit => {
    const to = targets.get(unit.id)!;
    const trip = trips.current.get(unit.id);
    const from = !trip ? (unit.stage === 'q0' ? DOOR : to) : trip.stage === unit.stage ? trip.from : trip.at;
    const progress = unit.travel > 0 ? Math.min(1, Math.max(0, 1 - unit.travel / stats.travelSeconds)) : 1;
    const at = progress < 1 ? alongAisle(from, to, progress) : to;
    next.set(unit.id, { stage: unit.stage, from: progress < 1 ? from : to, at });
    return { unit, at };
  });
  trips.current = next;

  const bench = (index: 0 | 1 | 2 | 3) => {
    const table = index === 3 ? GATE : BENCHES[index].table;
    const stage = (index === 3 ? 'gate' : `s${index}`) as FlowUnit['stage'];
    const engineer = ENGINEERS.find(item => item.id === game.activeTeam[ROLES[index]] && game.engineerIds.includes(item.id));
    const art = engineer ? ARTWORK.engineers[engineer.id] : ARTWORK.roles[ROLES[index]];
    const busy = count(stage);
    return <React.Fragment key={stage}>
      <View style={box(table.x - (index === 3 ? 30 : 46), table.y - (index === 3 ? 30 : 30), TABLE_W + 40, 14)}>
        <Text numberOfLines={1} style={[S.name, text(10)]}>{STATION_NAMES[index]} · {busy}/{stats.slots[index]}</Text>
      </View>
      <View style={[box(table.x, table.y, index === 3 ? 100 : TABLE_W, TABLE_H), S.table, { borderRadius: 6 * k }]}>
        {index < 3 && <Image source={ARTWORK.equipment[BENCHES[index].equipmentId]} style={{ width: 30 * k, height: 30 * k }} resizeMode="contain" />}
        <Text style={[S.small, text(9)]}>{stats.seconds[index].toFixed(1)}s · {Math.round(STATION_PAY[index] * 100)}%</Text>
      </View>
      {Array.from({ length: stats.slots[index] }, (_, slot) => {
        const spot = seat(table, slot);
        return <View key={slot} style={[box(spot.x - 9, spot.y - 9, 18, 18), S.stool, { borderRadius: 9 * k }]} />;
      })}
      <Image source={art} style={[box(table.x - (index === 3 ? 34 : 42), table.y - 2, 32, 32), S.avatar, { borderRadius: 16 * k }]} resizeMode="contain" />
      <View style={[index === 3 ? box(table.x + 50, table.y + 32, 50, 18) : box(table.x + TABLE_W + 1, table.y + 6, 50, 18), S.payBox]} pointerEvents="none">
        <Pay summary={summary} source={stage as PayoutSource} reduceMotion={reduceMotion} />
      </View>
    </React.Fragment>;
  };

  const queueLabel = (index: number, label: string) => {
    const origin = BENCHES[index].queue;
    const length = count(`q${index}` as FlowUnit['stage']);
    return <View style={box(origin.x, origin.y + 14, 160, 12)}>
      <Text numberOfLines={1} style={[S.small, text(8), length >= QUEUE_LIMIT * 0.75 && { color: COLORS.red }]}>{label} · {length >= QUEUE_LIMIT ? 'FULL' : `${length} waiting`}</Text>
    </View>;
  };

  const serving = (unit: FlowUnit) => {
    const index = unit.stage === 'room' ? -1 : ['s0', 's1', 's2', 'gate'].indexOf(unit.stage);
    if (unit.stage !== 'room' && index < 0) return undefined;
    if (unit.travel > 0) return undefined;
    const total = index < 0 ? stats.rooms[unit.room].seconds : stats.seconds[index];
    return 1 - Math.min(1, unit.work / total);
  };

  return <View style={S.map}>
    <View style={S.frame} onLayout={event => setWidth(Math.min(MAX_PLAN_WIDTH, event.nativeEvent.layout.width))}>
      {width > 0 && <View style={[S.plan, { width: PLAN_W * k, height: PLAN_H * k }]}>
        {AISLES.slice(0, 3).map(y => <View key={y} style={[box(20, y - 1, 265, 2), S.path]} />)}
        <View style={[box(90, AISLES[3] - 1, 200, 2), S.path]} />
        <View style={[box(CORRIDOR - 1, 8, 2, AISLES[3] - 8), S.path]} />
        <View style={[box(CORRIDOR - 36, -2, 72, 18), S.door]}><Text style={[S.doorText, text(8)]}>ENTRANCE</Text></View>
        <View style={box(8, 4, 140, 14)}><Text numberOfLines={1} style={[S.small, text(8)]}>{intakeLabel}</Text></View>
        {queueLabel(0, 'INTAKE')}
        {queueLabel(1, 'REWORK QUEUE')}
        {queueLabel(2, 'CHECKPOINT')}
        {bench(0)}{bench(1)}{bench(2)}

        {SIDE_ROOMS.map((room, index) => {
          const config = stats.rooms[index];
          const inside = units.filter(unit => unit.stage === 'room' && unit.room === index).length;
          return <Pressable key={room.id} disabled={config.open || game.credits < room.price} onPress={() => onUnlockRoom(room.id)}
            accessibilityRole="button" accessibilityLabel={config.open ? room.name : `Unlock ${room.name} for ${peso(room.price)}`}
            style={[box(ROOM_X, roomY(index), 126, 96), S.room, !config.open && S.locked]}>
            <Text numberOfLines={2} style={[S.small, text(8), { textAlign: 'center' }]}>{room.name}</Text>
            <Image source={config.open ? ARTWORK.equipment[room.equipmentId] : ARTWORK.ui.iconLock} style={{ width: 28 * k, height: 28 * k }} resizeMode="contain" />
            {config.open ? <Text style={[S.small, text(8), S.roomCount]}>{inside}/{config.slots}</Text>
              : <View style={[S.priceTag, game.credits >= room.price && { backgroundColor: COLORS.blue }]}>
                <Text style={[S.price, text(10)]}>{peso(room.price)}</Text>
              </View>}
            <Pay summary={summary} source={`room${index}` as PayoutSource} reduceMotion={reduceMotion} />
          </Pressable>;
        })}

        <View style={[box(12, 360, 170, 88), S.zone]}>
          <Text style={[S.small, text(9)]}>WAITING AREA · {count('wait')}/{stats.waitingSlots}</Text>
        </View>
        {Array.from({ length: stats.waitingSlots }, (_, slot) => {
          const spot = line({ x: 24, y: 386 }, slot, 10, 16, 16);
          return <View key={slot} style={[box(spot.x - 6, spot.y - 6, 12, 12), S.chair]} />;
        })}
        <View style={[box(202, 360, 146, 88), S.zone]} />
        {bench(3)}

        <View style={[box(CORRIDOR + 96, 448, 4, 52), S.path]} />
        <View style={box(12, 466, 250, 14)}>
          <Text style={[S.name, text(10)]}>BATCH TRANSPORT · {away > 0 ? `next truck in ${Math.ceil(away)}s` : `${load}/${stats.truckSlots}`}</Text>
        </View>
        <View style={[box(12, 494, 290, 40), S.cargo, away > 0 && { opacity: 0.3 }]}>
          {Array.from({ length: stats.truckSlots }, (_, slot) =>
            <View key={slot} style={{ width: 9 * k, height: 9 * k, borderRadius: 2, backgroundColor: slot < load ? COLORS.greenDeep : '#fff' }} />)}
        </View>
        <View style={[box(306, 502, 40, 32), S.cab, away > 0 && { opacity: 0.3 }]} />
        <View style={box(252, 464, 90, 18)} pointerEvents="none">
          <Pay summary={summary} source="truck" reduceMotion={reduceMotion} />
        </View>

        {positions.map(({ unit, at }) => <Walker key={unit.id} unit={unit} x={at.x * k} y={at.y * k} size={DOT * k} served={serving(unit)} reduceMotion={reduceMotion} />)}
      </View>}
    </View>
  </View>;
}

const S = StyleSheet.create({
  map: { gap: 6 },
  frame: { width: '100%', alignItems: 'center' },
  plan: { backgroundColor: '#F7FAFD', borderWidth: 4, borderColor: '#7F9AB8', borderRadius: 18, overflow: 'hidden' },
  path: { backgroundColor: '#C9D6E6' },
  chair: { backgroundColor: '#DCE3EC', borderRadius: 3 },
  door: { backgroundColor: COLORS.blueLight, borderRadius: 4, alignItems: 'center', justifyContent: 'flex-end' },
  doorText: { fontWeight: '900', color: COLORS.navy },
  table: { backgroundColor: '#BFE3DA', borderWidth: 2, borderColor: '#3F8F80', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  stool: { backgroundColor: COLORS.paleBlue, borderWidth: 1, borderColor: '#AFC3DB' },
  avatar: { backgroundColor: COLORS.paleBlue },
  name: { fontWeight: '900', color: COLORS.ink },
  small: { fontWeight: '800', color: COLORS.muted },
  room: { backgroundColor: '#fff', borderWidth: 2, borderColor: '#9DB3CC', borderRadius: 8, padding: 3, alignItems: 'center', gap: 2 },
  locked: { backgroundColor: '#E9EEF4' },
  roomCount: { position: 'absolute', right: 4, bottom: 2 },
  priceTag: { backgroundColor: '#B6C0CC', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 },
  price: { fontWeight: '900', color: '#fff' },
  zone: { borderWidth: 1, borderStyle: 'dashed', borderColor: '#AFC3DB', borderRadius: 10, padding: 5, backgroundColor: '#fff' },
  payBox: { alignItems: 'flex-start', zIndex: 4 },
  pay: { fontSize: 12, fontWeight: '900', color: COLORS.greenDeep },
  cargo: { flexDirection: 'row', flexWrap: 'wrap', alignContent: 'center', gap: 3, paddingHorizontal: 6, borderRadius: 7, backgroundColor: COLORS.paleBlue, borderWidth: 2, borderColor: COLORS.ink },
  cab: { borderTopRightRadius: 12, backgroundColor: COLORS.blue, borderWidth: 2, borderColor: COLORS.ink }
});
