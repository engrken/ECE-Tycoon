import React, { useEffect, useRef } from 'react';
import {
  Animated, Image, ImageBackground, Pressable, StyleSheet, Text, View, type ImageSourcePropType
} from 'react-native';
import { ARTWORK } from '../assets/artwork';
import { ENGINEERS } from '../data/engineers';
import type { FacilityProductionConfig } from '../data/production';
import type { GameState } from '../types/game';

type Role = 'Lead' | 'Diagnostics' | 'Supply' | 'QA';

type Props = {
  facilityName: string;
  sector: number;
  production: FacilityProductionConfig;
  activeTeam: GameState['activeTeam'];
  engineerIds: string[];
  unitPaths: boolean;
  batchProgress: number;
  capacity: number;
  totalDispatches: number;
  boardsInspected: number;
  onStationPress: (title: string) => void;
};

const ROLES: Role[] = ['Lead', 'Diagnostics', 'Supply', 'QA'];
const ROLE_EMOJI: Record<Role, string> = {
  Lead: '👷',
  Diagnostics: '🧑‍🔬',
  Supply: '🧑‍🏭',
  QA: '🧑‍💻'
};
const ROLE_TASK = (role: Role, stations: FacilityProductionConfig['stations']) => {
  if (role === 'Lead') return 'LINE COORDINATION';
  if (role === 'Diagnostics') return stations[0]?.[1] || 'DIAGNOSTICS';
  if (role === 'Supply') return 'MATERIAL HANDLING';
  return stations[stations.length - 1]?.[1] || 'QUALITY CHECK';
};
const STATION_EQUIPMENT: Record<number, string[]> = {
  1: ['soldering-iron', 'dmm', 'hot-air', 'oscilloscope'],
  2: ['stencil', 'pick-place', 'reflow', 'aoi'],
  3: ['programmable-psu', 'spectrum', 'signal-gen', 'emc'],
  4: ['logic-analyzer', 'dmm', 'nanovna', 'thermal-camera'],
  5: ['wafer-slicer', 'mask-aligner', 'etcher', 'probe-station']
};
const SECTOR_TONE: Record<number, { soft: string; accent: string; label: string }> = {
  1: { soft: '#E5F4EE', accent: '#23866C', label: 'REPAIR & BENCH LAB' },
  2: { soft: '#E6F0FB', accent: '#347DBA', label: 'PCB & EMS FACTORY' },
  3: { soft: '#ECEBFC', accent: '#655CC1', label: 'RF & COMMUNICATIONS' },
  4: { soft: '#E5F3F2', accent: '#278C91', label: 'EMBEDDED & IoT' },
  5: { soft: '#EAEFFC', accent: '#526DB0', label: 'SEMICONDUCTOR FAB' }
};

function Worker({ role, index, engineerId, engineerName, task, accent }: {
  role: Role; index: number; engineerId?: string; engineerName?: string; task: string; accent: string;
}) {
  const bob = useRef(new Animated.Value(0)).current;
  const toolTurn = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const movement = Animated.loop(Animated.sequence([
      Animated.delay(index * 110),
      Animated.timing(bob, { toValue: 1, duration: 560, useNativeDriver: true }),
      Animated.timing(bob, { toValue: 0, duration: 560, useNativeDriver: true })
    ]));
    const tool = Animated.loop(Animated.timing(toolTurn, {
      toValue: 1, duration: 1500 + index * 130, useNativeDriver: true
    }));
    movement.start();
    tool.start();
    return () => { movement.stop(); tool.stop(); };
  }, [bob, toolTurn, index]);

  const translateY = bob.interpolate({ inputRange: [0, 1], outputRange: [0, -3] });
  const rotate = toolTurn.interpolate({ inputRange: [0, 1], outputRange: ['-12deg', '12deg'] });
  const assigned = Boolean(engineerId && engineerName);
  return (
    <View style={styles.workerCard}>
      <View style={styles.workerTop}>
        <Animated.View style={[styles.workerAvatar, { transform: [{ translateY }] }]}>
          {assigned
            ? <Image source={ARTWORK.engineers[engineerId as string]} style={styles.portrait} resizeMode="contain" />
            : <Text style={styles.genericWorker}>{ROLE_EMOJI[role]}</Text>}
        </Animated.View>
        <Animated.Text style={[styles.toolMotion, { color: accent, transform: [{ rotate }] }]}>⚙</Animated.Text>
      </View>
      <Text numberOfLines={1} style={styles.workerName}>{engineerName || `Floor Tech ${index + 1}`}</Text>
      <Text style={[styles.workerRole, { color: accent }]}>{role.toUpperCase()}</Text>
      <Text numberOfLines={1} style={styles.workerTask}>{task}</Text>
      <View style={styles.workingTag}><View style={[styles.liveDot, { backgroundColor: accent }]} /><Text style={styles.workingText}>{assigned ? 'SPECIALIST' : 'WORKING'}</Text></View>
    </View>
  );
}

function ConveyorBoard({ index }: { index: number }) {
  const travel = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const animation = Animated.loop(Animated.timing(travel, {
      toValue: 1, duration: 3000, delay: index * 850, useNativeDriver: true
    }));
    animation.start();
    return () => animation.stop();
  }, [travel, index]);
  const translateX = travel.interpolate({ inputRange: [0, 1], outputRange: [-30, 238] });
  return (
    <Animated.View style={[styles.board, { transform: [{ translateX }] }]}>
      <Text style={styles.boardMark}>▦</Text>
      <View style={styles.boardPads}><View /><View /><View /></View>
    </Animated.View>
  );
}

function StationControl({ station, equipmentArt, index, activeIndex, accent, onPress }: {
  station: [string, string, string]; equipmentArt: ImageSourcePropType; index: number; activeIndex: number; accent: string; onPress: () => void;
}) {
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const animation = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 720 + index * 70, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0, duration: 720 + index * 70, useNativeDriver: true })
    ]));
    animation.start();
    return () => animation.stop();
  }, [pulse, index]);
  const isActive = index === activeIndex;
  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [isActive ? 0.94 : 0.98, isActive ? 1.08 : 1.02] });
  const opacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [isActive ? 0.65 : 0.3, isActive ? 1 : 0.65] });
  const status = index < activeIndex ? 'COMPLETE' : isActive ? 'ACTIVE' : 'QUEUED';
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.station, isActive && { borderColor: accent, backgroundColor: '#FFFFFF' }, pressed && { opacity: 0.78 }]}>
      <View style={styles.stationHeading}>
        <Animated.View style={{ opacity, transform: [{ scale }] }}>
          <Image source={equipmentArt} style={styles.machineArt} resizeMode="contain" />
        </Animated.View>
        <View style={{ alignItems: 'flex-end', gap: 2 }}>
          <Text style={[styles.stationStatus, { color: isActive ? accent : '#77889A' }]}>{status}</Text>
          <Text style={[styles.machineGlyph, { color: accent }]}>{station[0]}</Text>
        </View>
      </View>
      <Text numberOfLines={1} style={styles.stationTitle}>{station[1]}</Text>
      <Text numberOfLines={2} style={styles.stationSubtitle}>{station[2]}</Text>
      <Text style={[styles.stationAction, { color: accent }]}>TAP TO BOOST</Text>
    </Pressable>
  );
}

export function ProductionFloorScene(props: Props) {
  const {
    facilityName, sector, production, activeTeam, engineerIds, unitPaths, batchProgress,
    capacity, totalDispatches, boardsInspected, onStationPress
  } = props;
  const tone = SECTOR_TONE[sector] || SECTOR_TONE[1];
  const safeCapacity = Math.max(1, capacity);
  const progress = Math.min(100, Math.max(0, (batchProgress % safeCapacity) / safeCapacity * 100));
  const activeIndex = Math.min(production.stations.length - 1, Math.floor(progress / 100 * production.stations.length));
  const assignedWorkers = ROLES.map((role) => {
    const id = activeTeam[role];
    const engineer = id && engineerIds.includes(id) ? ENGINEERS.find(item => item.id === id) : undefined;
    return { role, id: engineer?.id, name: engineer?.name, task: ROLE_TASK(role, production.stations) };
  });

  return (
    <ImageBackground source={ARTWORK.backgrounds.floorTile} resizeMode="repeat" imageStyle={{ opacity: 0.12 }} style={[styles.scene, { backgroundColor: tone.soft }]}>
      <View style={styles.heading}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.eyebrow, { color: tone.accent }]}>LIVE WORKCELL · SECTOR {sector}</Text>
          <Text style={styles.lineTitle}>{production.lineTitle}</Text>
          <Text style={styles.facilityName}>{facilityName} · {tone.label}</Text>
        </View>
        <View style={[styles.statusPill, { borderColor: tone.accent }]}>
          <View style={[styles.liveDot, { backgroundColor: tone.accent }]} />
          <Text style={[styles.statusText, { color: tone.accent }]}>RUNNING</Text>
        </View>
      </View>

      <View style={styles.environment}>
        <Image source={ARTWORK.sectors[sector] || ARTWORK.sectors[1]} style={styles.sectorArt} resizeMode="contain" />
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={styles.environmentTitle}>PRODUCTION ENVIRONMENT</Text>
          <Text style={styles.environmentText}>{production.intakeLabel}  →  {production.shipmentLabel}</Text>
          <Text style={styles.environmentHint}>Technicians, equipment and materials are active on this line.</Text>
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>SHOP-FLOOR CREW</Text>
        <Text style={styles.sectionMeta}>4 WORK AREAS</Text>
      </View>
      <View style={styles.crewRow}>
        {assignedWorkers.map((worker, index) => (
          <Worker key={worker.role} role={worker.role} index={index} engineerId={worker.id} engineerName={worker.name} task={worker.task} accent={tone.accent} />
        ))}
      </View>

      {unitPaths && (
        <View style={styles.conveyorPanel}>
          <View style={styles.conveyorLabelRow}>
            <Text style={styles.sectionTitle}>MATERIAL TRANSFER</Text>
            <Text style={[styles.sectionMeta, { color: tone.accent }]}>LIVE FLOW</Text>
          </View>
          <View style={styles.conveyorTrack}>
            <View style={styles.rollerRow}>{Array.from({ length: 12 }, (_, i) => <View key={i} style={styles.roller} />)}</View>
            <ConveyorBoard index={0} />
            <ConveyorBoard index={1} />
            <ConveyorBoard index={2} />
          </View>
        </View>
      )}

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>MACHINE WORKSTATIONS</Text>
        <Text style={styles.sectionMeta}>STAGE {activeIndex + 1} / {production.stations.length}</Text>
      </View>
      <View style={styles.stationGrid}>
        {production.stations.map((station, index) => {
          const equipmentId = STATION_EQUIPMENT[sector]?.[index] || STATION_EQUIPMENT[1][index];
          const equipmentArt = ARTWORK.equipment[equipmentId];
          return <StationControl key={station[1]} station={station} equipmentArt={equipmentArt} index={index} activeIndex={activeIndex} accent={tone.accent} onPress={() => onStationPress(station[1])} />;
        })}
      </View>

      <View style={styles.shipment}>
        <View style={styles.shipmentHeader}>
          <Text style={styles.sectionTitle}>{production.shipmentLabel}</Text>
          <Text style={[styles.progressLabel, { color: tone.accent }]}>{Math.floor(progress)}% COMPLETE</Text>
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progress}%`, backgroundColor: tone.accent }]} />
        </View>
        <View style={styles.statsRow}>
          <Text style={styles.statText}>{totalDispatches} lots dispatched</Text>
          <Text style={styles.statText}>{boardsInspected} boards inspected</Text>
        </View>
        <Text style={styles.workSlotText}>{capacity} work slots · automatic production continues while the game runs</Text>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  scene: { borderWidth: 1, borderColor: '#C9D9E6', borderRadius: 15, padding: 10, gap: 9, overflow: 'hidden' },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  eyebrow: { fontSize: 8, fontWeight: '900', letterSpacing: 0.8 },
  lineTitle: { fontSize: 14, fontWeight: '900', color: '#1C344E' },
  facilityName: { fontSize: 8, fontWeight: '800', color: '#6A7D90' },
  statusPill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 7, paddingVertical: 5, backgroundColor: '#FFFFFF', borderRadius: 9, borderWidth: 1 },
  liveDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 8, fontWeight: '900' },
  environment: { flexDirection: 'row', alignItems: 'center', gap: 9, padding: 8, borderRadius: 11, backgroundColor: 'rgba(255,255,255,0.82)', borderWidth: 1, borderColor: 'rgba(170,190,207,0.6)' },
  sectorArt: { width: 56, height: 56 },
  environmentTitle: { fontSize: 8, fontWeight: '900', color: '#425D78', letterSpacing: 0.6 },
  environmentText: { fontSize: 9, fontWeight: '900', color: '#1C344E' },
  environmentHint: { fontSize: 7, fontWeight: '700', color: '#6A7D90' },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontSize: 8, fontWeight: '900', letterSpacing: 0.5, color: '#415A74' },
  sectionMeta: { fontSize: 7, fontWeight: '900', color: '#7A8EA2' },
  crewRow: { flexDirection: 'row', gap: 5 },
  workerCard: { flex: 1, minWidth: 0, alignItems: 'center', paddingVertical: 5, paddingHorizontal: 2, gap: 2, backgroundColor: 'rgba(255,255,255,0.88)', borderWidth: 1, borderColor: '#D4E0E9', borderRadius: 10 },
  workerTop: { width: 43, height: 43, alignItems: 'center', justifyContent: 'center' },
  workerAvatar: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  portrait: { width: 40, height: 40 },
  genericWorker: { fontSize: 29 },
  toolMotion: { position: 'absolute', right: -4, top: 0, fontSize: 12, fontWeight: '900' },
  workerName: { maxWidth: '100%', fontSize: 8, fontWeight: '900', color: '#243B52' },
  workerRole: { fontSize: 7, fontWeight: '900', letterSpacing: 0.5 },
  workerTask: { maxWidth: '100%', fontSize: 6, fontWeight: '800', color: '#687D91' },
  workingTag: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 1 },
  workingText: { fontSize: 6, fontWeight: '900', color: '#5C7085' },
  conveyorPanel: { gap: 4, paddingHorizontal: 2 },
  conveyorLabelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  conveyorTrack: { height: 25, backgroundColor: '#B9C9D5', borderRadius: 7, overflow: 'hidden', justifyContent: 'center', borderTopWidth: 2, borderBottomWidth: 2, borderColor: '#91A7B7' },
  rollerRow: { position: 'absolute', top: 1, bottom: 1, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' },
  roller: { width: 5, height: 5, borderRadius: 3, backgroundColor: '#6B8193' },
  board: { position: 'absolute', top: 3, left: 0, width: 25, height: 17, borderRadius: 3, backgroundColor: '#BDE2C9', borderWidth: 1, borderColor: '#418C6A', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 2 },
  boardMark: { fontSize: 9, color: '#28694C', fontWeight: '900' },
  boardPads: { flexDirection: 'row', gap: 1 },
  stationGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 6 },
  station: { width: '48.5%', minHeight: 78, padding: 7, gap: 3, backgroundColor: 'rgba(255,255,255,0.84)', borderWidth: 1, borderColor: '#D0DDE7', borderRadius: 10, justifyContent: 'space-between' },
  stationHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  machineArt: { width: 40, height: 38 },
  machineGlyph: { fontSize: 10, fontWeight: '900' },
  stationStatus: { fontSize: 6, fontWeight: '900' },
  stationTitle: { fontSize: 8, fontWeight: '900', color: '#243B52' },
  stationSubtitle: { fontSize: 7, color: '#73859A', lineHeight: 10 },
  stationAction: { fontSize: 6, fontWeight: '900', letterSpacing: 0.5 },
  shipment: { gap: 5, padding: 8, backgroundColor: 'rgba(255,255,255,0.86)', borderRadius: 10, borderWidth: 1, borderColor: '#D0DDE7' },
  shipmentHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4 },
  progressLabel: { fontSize: 8, fontWeight: '900' },
  progressTrack: { height: 7, overflow: 'hidden', backgroundColor: '#E1E8EF', borderRadius: 5 },
  progressFill: { height: 7, borderRadius: 5 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 4 },
  statText: { fontSize: 7, fontWeight: '800', color: '#61758A' },
  workSlotText: { fontSize: 7, fontWeight: '700', color: '#7B8CA0' }
});
