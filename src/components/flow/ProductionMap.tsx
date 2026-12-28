import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { ARTWORK } from '../../assets/artwork';
import { COLORS } from '../../lib/config';
import { ENGINEERS } from '../../data/engineers';
import { peso } from '../../engine/format';
import { BUS_LINE, deriveStats, QUEUE_LIMIT, roomPrice, roomsFor, STATION_PAY } from '../../engine/flow/config';
import type { FlowSummary, FlowUnit, PayoutSource } from '../../engine/flow/types';
import { FACILITY_PRODUCTION } from '../../data/production';
import { FACILITIES } from '../../data/facilities';
import type { Facility, GameState } from '../../types/game';
import {
  BENCH_Y, benchLane, BUS_DOOR_X, BUS_LANE, busPoint, CORRIDOR, CROSS, dockPoint, doorSpot, GATE_LANE, GATE_SPINE, gatePoint, joinPaths, lengthOf, LOOP_X,
  placePoint, placeX, PLAN_W, type Held, type Point, QUEUE_SHOWN, queueLane, ROOM_X, roomLane, route, split, type Spot, spots, WAIT_COLUMNS, WAIT_SPINE, waitLane, waitPoint
} from './floorTrack';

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

const PLAN_H = 560;
const DOT = 13;
const STEP_MS = 500;
/** Below this scale the labels stop being readable, so the plan scrolls instead. */
const MIN_SCALE = 0.8;
const TRACK = '#3B4A63';
const BENCH_TINT = [COLORS.blue, COLORS.greenDeep, COLORS.amber, COLORS.violet];
/** Bench equipment and building colours follow the sector a facility belongs to. */
const SECTOR_LOOK = [
  { equipment: ['soldering-iron', 'dmm', 'hot-air', 'logic-analyzer', 'oscilloscope', 'thermal-camera'], floor: '#F4F7FB', wall: '#7F9AB8', table: '#CDEBE3', edge: '#3F8F80' },
  { equipment: ['stencil', 'pick-place', 'reflow', 'wave-solder', 'aoi', 'xray'], floor: '#F1F8F1', wall: '#6F9E78', table: '#DCEFC9', edge: '#5C8A3A' },
  { equipment: ['programmable-psu', 'eload', 'nanovna', 'spectrum', 'signal-gen', 'emc'], floor: '#F6F3FC', wall: '#8F7FBE', table: '#E4DBF6', edge: '#6F58AE' },
  { equipment: ['logic-analyzer', 'oscilloscope', 'pick-place', 'programmable-psu', 'signal-gen', 'aoi'], floor: '#FFF7EC', wall: '#C49358', table: '#FBE5C4', edge: '#B0772B' },
  { equipment: ['wafer-slicer', 'spin-coater', 'mask-aligner', 'etcher', 'probe-station', 'euv'], floor: '#EEF7FA', wall: '#4F8FA8', table: '#CDE9F2', edge: '#2F7690' }
] as const;

/** A stretch of the painted line, between two points that share an x or a y. */
function Line({ from, to, k }: { from: Point; to: Point; k: number }) {
  const width = 3 * k;
  return <View style={{
    position: 'absolute', backgroundColor: TRACK, borderRadius: width,
    left: Math.min(from.x, to.x) * k - width / 2, top: Math.min(from.y, to.y) * k - width / 2,
    width: Math.abs(to.x - from.x) * k + width, height: Math.abs(to.y - from.y) * k + width
  }} />;
}
const Track = ({ points, k, layout }: { points: Point[]; k: number; layout: number }) => {
  const placed = points.map(point => placePoint(layout, point));
  return <>{placed.slice(1).map((point, i) => <Line key={i} from={placed[i]} to={point} k={k} />)}</>;
};

/** The bus waits at its stop, drives off when full, and comes back from the other side. */
function Bus({ away, trip, load, seats, k, layout, reduceMotion }: { away: number; trip: number; load: number; seats: number; k: number; layout: number; reduceMotion: boolean }) {
  const t = away > 0 ? Math.min(1, away / trip) : 0;
  const mirrored = placeX(layout, 0, BUS_LANE, 0) !== 0;
  const offset = (t > 0.5 ? -(1 - t) : t) * 2 * PLAN_W * (mirrored ? -1 : 1) * k;
  const x = useRef(new Animated.Value(offset)).current;
  const last = useRef(offset);
  useEffect(() => {
    const jumped = Math.abs(offset - last.current) > PLAN_W * k * 0.8;
    last.current = offset;
    if (jumped || reduceMotion) { x.setValue(offset); return; }
    const animation = Animated.timing(x, { toValue: offset, duration: STEP_MS, easing: Easing.linear, useNativeDriver: nativeDriver });
    animation.start();
    return () => animation.stop();
  }, [offset, x, k, reduceMotion]);
  const width = 236;
  const left = placeX(layout, 40, BUS_LANE, width);
  return <Animated.View pointerEvents="none" style={{ position: 'absolute', left: left * k, top: 488 * k, width: width * k, height: 58 * k, transform: [{ translateX: x }] }}>
    <View style={[S.bus, { height: 46 * k, borderTopLeftRadius: (mirrored ? 8 : 18) * k, borderTopRightRadius: (mirrored ? 18 : 8) * k, flexDirection: mirrored ? 'row-reverse' : 'row' }]}>
      <View style={[S.busDoor, { width: 26 * k, marginHorizontal: 7 * k }]} />
      <View style={[S.seats, { gap: 3 * k }]}>
        {Array.from({ length: seats }, (_, seat) =>
          <View key={seat} style={{ width: 8 * k, height: 9 * k, borderRadius: 2 * k, backgroundColor: seat < load ? COLORS.greenDeep : '#fff' }} />)}
      </View>
    </View>
    {[24, width - 56].map(wheel => <View key={wheel} style={[S.wheel, { left: wheel * k, top: 36 * k, width: 20 * k, height: 20 * k, borderRadius: 10 * k, borderWidth: 4 * k }]} />)}
  </Animated.View>;
}

/** Follows its path corner by corner, so it never leaves the line. */
function Walker({ unit, path, k, served, reduceMotion }: { unit: FlowUnit; path: Point[]; k: number; served?: number; reduceMotion: boolean }) {
  const size = DOT * k;
  const motion = React.useMemo(() => {
    const points = path.length > 1 ? path : [path[0], path[0]];
    const total = lengthOf(points) || 1;
    let walked = 0;
    const stops = points.map((point, i) => {
      if (i) walked += Math.abs(point.x - points[i - 1].x) + Math.abs(point.y - points[i - 1].y);
      return path.length > 1 ? walked / total : i;
    });
    return { t: new Animated.Value(reduceMotion || path.length < 2 ? 1 : 0), stops, x: points.map(p => p.x * k), y: points.map(p => p.y * k) };
  }, [path, k, reduceMotion]);
  useEffect(() => {
    if (reduceMotion || path.length < 2) return;
    const animation = Animated.timing(motion.t, { toValue: 1, duration: STEP_MS, easing: Easing.linear, useNativeDriver: nativeDriver });
    animation.start();
    return () => animation.stop();
  }, [motion, path, reduceMotion]);
  return <Animated.View pointerEvents="none" style={{
    position: 'absolute', left: -size / 2, top: -size / 2, width: size, height: size, borderRadius: size / 2,
    backgroundColor: DOTS[unit.id % DOTS.length], borderWidth: 2, borderColor: '#fff', zIndex: 3,
    transform: [
      { translateX: motion.t.interpolate({ inputRange: motion.stops, outputRange: motion.x }) },
      { translateY: motion.t.interpolate({ inputRange: motion.stops, outputRange: motion.y }) }
    ]
  }}>
    {served !== undefined && <View style={{
      position: 'absolute', left: -4, top: -4, right: -4, bottom: -4, borderRadius: size, borderWidth: 2,
      borderTopColor: served > 0 ? COLORS.blue : '#D5E2F1', borderRightColor: served >= 0.25 ? COLORS.blue : '#D5E2F1',
      borderBottomColor: served >= 0.5 ? COLORS.blue : '#D5E2F1', borderLeftColor: served >= 0.75 ? COLORS.blue : '#D5E2F1'
    }} />}
  </Animated.View>;
}

type Trip = { stage: string; spot: Spot; ahead: Point[]; path: Point[]; at: number; layout: number; drawn: Point[] };

/** Turns the engine's units into the stretch of line each one covers in this update. */
function useTrips(units: FlowUnit[], travelSeconds: number, at: number, layout: number) {
  const trips = useRef(new Map<number, Trip>());
  const held = useRef<Held>(new Map()).current;
  const targets = spots(units, held);
  const next = new Map<number, Trip>();
  const walkers = units.map(unit => {
    const spot = targets.get(unit.id)!;
    let trip = trips.current.get(unit.id);
    if (!trip) {
      const start = unit.stage === 'q0' && unit.travel > 0 ? doorSpot : spot;
      const here = [{ x: start.x, y: start.y }];
      trip = { stage: unit.stage, spot: start, ahead: here, path: here, at, layout, drawn: here.map(p => placePoint(layout, p)) };
    }
    const moved = trip.stage !== unit.stage || trip.spot.x !== spot.x || trip.spot.y !== spot.y;
    const ahead = moved ? joinPaths(trip.ahead, route(trip.spot, spot)) : trip.ahead;
    // Cover an equal share of what is left on every update until the engine says it has arrived.
    const share = unit.travel > 0 ? STEP_MS / 1000 / (unit.travel + STEP_MS / 1000) : 1;
    let entry: Trip = trip;
    // Redraws between engine updates must not move anyone on.
    if (moved || (trip.at !== at && (ahead.length > 1 || trip.path.length > 1))) {
      const [walked, rest] = split(ahead, lengthOf(ahead) * Math.min(1, Math.max(0, travelSeconds ? share : 1)));
      entry = { stage: unit.stage, spot, ahead: rest, path: walked, at, layout, drawn: walked.map(p => placePoint(layout, p)) };
    } else if (trip.layout !== layout) {
      entry = { ...trip, layout, drawn: trip.path.map(p => placePoint(layout, p)) };
    }
    next.set(unit.id, entry);
    return { unit, path: entry.drawn, hidden: !!spot.hidden && entry.ahead.length < 2 };
  });
  trips.current = next;
  return walkers.filter(walker => !walker.hidden);
}

type Props = {
  facility: Facility; game: GameState; summary: FlowSummary | null; intakeLabel: string; sector: number;
  reduceMotion: boolean; viewHeight: number; onUnlockRoom: (id: string) => void;
};

export function ProductionMap({ facility, game, summary, intakeLabel, reduceMotion, viewHeight, onUnlockRoom }: Props) {
  const [width, setWidth] = useState(0);
  const now = game.flow?.at ?? Date.now();
  const stats = deriveStats(game, now);
  const units = game.flow?.units ?? [];
  const count = (stage: FlowUnit['stage']) => units.filter(unit => unit.stage === stage).length;
  const load = game.flow?.truckLoad ?? 0;
  const away = game.flow?.truckAway ?? 0;
  // Fit the whole building into the space above the upgrades when that stays readable.
  const k = Math.min(width / PLAN_W, Math.max(MIN_SCALE, (viewHeight || Infinity) / PLAN_H));
  const order = Math.max(0, FACILITIES.findIndex(item => item.id === facility.id));
  const layout = order % 16;
  const rooms = roomsFor(facility.id);
  const look = SECTOR_LOOK[facility.sector - 1] ?? SECTOR_LOOK[0];
  const stations = FACILITY_PRODUCTION[facility.id]?.stations ?? FACILITY_PRODUCTION['garage-bench'].stations;
  const stationName = (index: number) => stations[index][1];
  const equipment = (index: number) => ARTWORK.equipment[look.equipment[(order + index) % look.equipment.length]];
  const box = (x: number, y: number, w: number, h: number) => ({ position: 'absolute' as const, left: placeX(layout, x, y, w) * k, top: y * k, width: w * k, height: h * k });
  const text = (size: number) => ({ fontSize: size * k });
  const walkers = useTrips(units, stats.travelSeconds, now, layout);

  const serving = (unit: FlowUnit) => {
    const index = ['s0', 's1', 's2', 'gate'].indexOf(unit.stage);
    if ((unit.stage !== 'room' && index < 0) || unit.travel > 0) return undefined;
    const total = unit.stage === 'room' ? stats.rooms[unit.room].seconds : stats.seconds[index];
    return 1 - Math.min(1, unit.work / total);
  };

  const staff = (index: number, x: number, y: number) => {
    const engineer = ENGINEERS.find(item => item.id === game.activeTeam[ROLES[index]] && game.engineerIds.includes(item.id));
    return <Image source={engineer ? ARTWORK.engineers[engineer.id] : ARTWORK.roles[ROLES[index]]}
      style={[box(x, y, 28, 28), S.avatar, { borderRadius: 14 * k, borderColor: BENCH_TINT[index] }]} resizeMode="contain" />;
  };
  const header = (index: number, x: number, y: number, w: number) => {
    const busy = count((index === 3 ? 'gate' : `s${index}`) as FlowUnit['stage']);
    const full = busy >= stats.slots[index];
    return <View style={[box(x, y, w, 14), S.header]}>
      <Text numberOfLines={1} style={[S.name, text(10)]}>{stationName(index)}</Text>
      <View style={[S.pill, full && { backgroundColor: '#FFE8D6' }]}><Text style={[S.pillText, text(8)]}>{busy}/{stats.slots[index]}</Text></View>
    </View>;
  };
  const docks = (slots: number, point: (slot: number) => Point) => Array.from({ length: slots }, (_, slot) => {
    const at = point(slot);
    return <View key={slot} style={[box(at.x - 8, at.y - 8, 16, 16), S.dock, { borderRadius: 8 * k }]} />;
  });

  const bench = (index: 0 | 1 | 2) => {
    const top = BENCH_Y[index];
    const length = count(`q${index}` as FlowUnit['stage']);
    const extra = length - QUEUE_SHOWN;
    return <React.Fragment key={index}>
      {header(index, 12, top, 158)}
      {staff(index, 20, top + 20)}
      <View style={[box(54, top + 18, 116, 30), S.table, { borderRadius: 7 * k, backgroundColor: look.table, borderColor: look.edge }]}>
        <Image source={equipment(index)} style={{ width: 26 * k, height: 26 * k }} resizeMode="contain" />
        <Text style={[S.small, text(9)]}>{stats.seconds[index].toFixed(1)}s · {Math.round(STATION_PAY[index] * 100)}%</Text>
      </View>
      {docks(stats.slots[index], slot => dockPoint(index, slot))}
      <View style={box(24, queueLane(index) + 8, 146, 11)}>
        <Text numberOfLines={1} style={[S.small, text(7.5), length >= QUEUE_LIMIT * 0.75 && { color: COLORS.red }]}>
          {['INTAKE', 'REWORK', 'CHECKPOINT'][index]} QUEUE · {length}{length >= QUEUE_LIMIT ? ' · FULL' : ''}{extra > 0 ? ` (+${extra} not shown)` : ''}
        </Text>
      </View>
      <View style={[box(126, benchLane(index) + 5, 46, 14), S.payBox]} pointerEvents="none">
        <Pay summary={summary} source={`s${index}` as PayoutSource} reduceMotion={reduceMotion} />
      </View>
    </React.Fragment>;
  };

  const waitRows = Math.ceil(stats.waitingSlots / WAIT_COLUMNS);

  return <View style={S.map}>
    <View style={S.frame} onLayout={event => setWidth(Math.min(MAX_PLAN_WIDTH, event.nativeEvent.layout.width))}>
      {width > 0 && <View key={facility.id} style={[S.plan, { width: PLAN_W * k, height: PLAN_H * k, backgroundColor: look.floor, borderColor: look.wall }]}>
        {/* Room shells sit under the line so the branch can run into them. */}
        {rooms.map((room, index) => {
          const open = stats.rooms[index].open;
          return <View key={room.id} style={[box(ROOM_X, BENCH_Y[index], 156, 100), S.room, { borderColor: look.wall }, !open && S.locked]} />;
        })}
        <View style={[box(10, 370, 164, 88), S.zone]} />
        <View style={[box(206, 370, 144, 88), S.zone]} />

        <Track k={k} layout={layout} points={[{ x: CORRIDOR, y: 8 }, { x: CORRIDOR, y: CROSS }]} />
        {[0, 1, 2].map(i => <React.Fragment key={i}>
          <Track k={k} layout={layout} points={[{ x: CORRIDOR, y: queueLane(i) }, { x: LOOP_X, y: queueLane(i) }, { x: LOOP_X, y: benchLane(i) }, { x: CORRIDOR, y: benchLane(i) }]} />
          {stats.rooms[i].open && <Track k={k} layout={layout} points={[{ x: CORRIDOR, y: roomLane(i) }, { x: ROOM_X + 24 + (stats.rooms[i].slots - 1) * 20, y: roomLane(i) }]} />}
        </React.Fragment>)}
        <Track k={k} layout={layout} points={[{ x: WAIT_SPINE, y: CROSS }, { x: CORRIDOR, y: CROSS }]} />
        <Track k={k} layout={layout} points={[{ x: CORRIDOR, y: CROSS }, { x: GATE_SPINE, y: CROSS }]} />
        <Track k={k} layout={layout} points={[{ x: WAIT_SPINE, y: CROSS }, { x: WAIT_SPINE, y: waitLane(waitRows - 1) }]} />
        {Array.from({ length: waitRows }, (_, row) =>
          <Track key={row} k={k} layout={layout} points={[{ x: WAIT_SPINE, y: waitLane(row) }, { x: waitPoint(0).x, y: waitLane(row) }]} />)}
        <Track k={k} layout={layout} points={[{ x: GATE_SPINE, y: CROSS }, { x: GATE_SPINE, y: BUS_LANE }]} />
        <Track k={k} layout={layout} points={[{ x: GATE_SPINE, y: GATE_LANE }, { x: gatePoint(stats.slots[3] - 1).x, y: GATE_LANE }]} />
        <Track k={k} layout={layout} points={[{ x: BUS_DOOR_X, y: BUS_LANE }, { x: Math.max(GATE_SPINE, busPoint(BUS_LINE - 1).x), y: BUS_LANE }]} />

        <View style={[box(CORRIDOR - 36, -2, 72, 16), S.door]}><Text style={[S.doorText, text(8)]}>ENTRANCE</Text></View>
        <View style={box(10, 4, 130, 12)}><Text numberOfLines={1} style={[S.small, text(7.5)]}>{intakeLabel}</Text></View>
        {bench(0)}{bench(1)}{bench(2)}

        {rooms.map((room, index) => {
          const config = stats.rooms[index];
          const inside = units.filter(unit => unit.stage === 'room' && unit.room === index).length;
          const price = roomPrice(game, room);
          const affordable = game.credits >= price;
          return <Pressable key={room.id} disabled={config.open || !affordable} onPress={() => onUnlockRoom(room.id)}
            accessibilityRole="button" accessibilityLabel={config.open ? room.name : `Unlock ${room.name} for ${peso(price)}`}
            style={[box(ROOM_X, BENCH_Y[index], 156, 100), S.roomBody]}>
            <Text numberOfLines={1} style={[S.name, text(8), !config.open && { color: COLORS.muted }]}>{room.name}</Text>
            <Image source={config.open ? ARTWORK.equipment[room.equipmentId as keyof typeof ARTWORK.equipment] : ARTWORK.ui.iconLock} style={{ width: 26 * k, height: 26 * k }} resizeMode="contain" />
            {config.open ? <Text style={[S.small, text(8), S.roomCount]}>{inside}/{config.slots}</Text> : <>
              <View style={[S.priceTag, affordable && { backgroundColor: COLORS.blue }]}>
                <Text style={[S.price, text(10)]}>{affordable ? 'UNLOCK ' : ''}{peso(price)}</Text>
              </View>
              <Text style={[S.small, text(7)]}>Skipped until unlocked</Text>
            </>}
            <View style={{ position: 'absolute', left: 6 * k, top: 40 * k }} pointerEvents="none">
              <Pay summary={summary} source={`room${index}` as PayoutSource} reduceMotion={reduceMotion} />
            </View>
          </Pressable>;
        })}
        {stats.rooms.map((room, index) => room.open && <React.Fragment key={index}>
          {docks(room.slots, slot => ({ x: ROOM_X + 24 + slot * 20, y: roomLane(index) }))}
        </React.Fragment>)}

        <View style={box(16, 372, 150, 11)}><Text style={[S.small, text(8)]}>WAITING AREA · {count('wait')}/{stats.waitingSlots}</Text></View>
        {Array.from({ length: stats.waitingSlots }, (_, slot) => {
          const at = waitPoint(slot);
          return <View key={slot} style={[box(at.x - 5, at.y - 5, 10, 10), S.chair]} />;
        })}

        {header(3, 212, 374, 136)}
        {staff(3, 214, 392)}
        <View style={[box(248, 391, 96, 28), S.table, { borderRadius: 7 * k, backgroundColor: look.table, borderColor: look.edge }]}>
          <Text style={[S.small, text(9)]}>{stats.seconds[3].toFixed(1)}s · {Math.round(STATION_PAY[3] * 100)}%</Text>
        </View>
        {docks(stats.slots[3], slot => gatePoint(slot))}
        <View style={[box(300, 440, 46, 14), S.payBox]} pointerEvents="none">
          <Pay summary={summary} source="gate" reduceMotion={reduceMotion} />
        </View>

        <View style={box(12, 458, 170, 12)}>
          <Text numberOfLines={1} style={[S.name, text(9)]}>BATCH BUS · {away > 0 ? `back in ${Math.ceil(away)}s` : `boarding ${load}/${stats.truckSlots}`} · line {count('bus')}/{BUS_LINE}</Text>
        </View>
        <Bus away={away} trip={stats.truckSeconds} load={away > 0 ? stats.truckSlots : load} seats={stats.truckSlots} k={k} layout={layout} reduceMotion={reduceMotion} />
        <View style={box(280, 500, 70, 18)} pointerEvents="none">
          <Pay summary={summary} source="truck" reduceMotion={reduceMotion} />
        </View>

        {walkers.map(({ unit, path }) => <Walker key={unit.id} unit={unit} path={path} k={k} served={serving(unit)} reduceMotion={reduceMotion} />)}
      </View>}
    </View>
  </View>;
}

const S = StyleSheet.create({
  map: { gap: 6 },
  frame: { width: '100%', alignItems: 'center' },
  plan: { backgroundColor: '#F4F7FB', borderWidth: 3, borderColor: '#7F9AB8', borderRadius: 18, overflow: 'hidden' },
  door: { backgroundColor: COLORS.blueLight, borderRadius: 4, alignItems: 'center', justifyContent: 'flex-end', zIndex: 2 },
  doorText: { fontWeight: '900', color: COLORS.navy },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pill: { backgroundColor: COLORS.paleBlue, borderRadius: 8, paddingHorizontal: 5 },
  pillText: { fontWeight: '900', color: COLORS.ink },
  table: { backgroundColor: '#CDEBE3', borderWidth: 2, borderColor: '#3F8F80', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  dock: { backgroundColor: '#fff', borderWidth: 2, borderColor: TRACK },
  chair: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#9DB3CC', borderRadius: 3 },
  avatar: { backgroundColor: '#fff', borderWidth: 2 },
  name: { fontWeight: '900', color: COLORS.ink },
  small: { fontWeight: '800', color: COLORS.muted },
  room: { backgroundColor: '#fff', borderWidth: 2, borderColor: '#9DB3CC', borderRadius: 10 },
  roomBody: { alignItems: 'center', padding: 4, gap: 2 },
  locked: { backgroundColor: '#E9EEF4', borderStyle: 'dashed' },
  roomCount: { position: 'absolute', right: 5, top: 36 },
  priceTag: { backgroundColor: '#8D9BB0', borderRadius: 7, paddingHorizontal: 8, paddingVertical: 2 },
  price: { fontWeight: '900', color: '#fff' },
  zone: { borderWidth: 1, borderColor: '#C3D4EA', borderRadius: 10, backgroundColor: '#fff' },
  payBox: { alignItems: 'flex-end', zIndex: 4 },
  pay: { fontSize: 12, fontWeight: '900', color: COLORS.greenDeep },
  bus: { backgroundColor: '#FFC940', borderWidth: 2, borderColor: COLORS.ink, borderBottomLeftRadius: 8, borderBottomRightRadius: 8, alignItems: 'center', paddingVertical: 3 },
  busDoor: { alignSelf: 'stretch', backgroundColor: COLORS.paleBlue, borderWidth: 2, borderColor: COLORS.ink, borderRadius: 4 },
  seats: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignContent: 'center', paddingHorizontal: 4 },
  wheel: { position: 'absolute', backgroundColor: '#fff', borderColor: COLORS.ink }
});
