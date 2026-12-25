import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo, Animated, Easing, Image, ImageBackground, Pressable, StyleSheet, Text, View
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
  boardsPerBatch: number;
  totalDispatches: number;
  boardsInspected: number;
  payoutLabel: string;
  stationBoostPercent: number;
  productionSpeed: number;
  speedBoostActive: boolean;
  appActive: boolean;
  onStationPress: (title: string) => void;
  onTrayPress: () => void;
};

const STAGE_ROLES: Role[] = ['Diagnostics', 'Supply', 'Lead', 'QA'];
const ROLE_ICON: Record<Role, string> = {
  Diagnostics: '⌕',
  Supply: '⚒',
  Lead: '∿',
  QA: '✓'
};
const STAGE_COLORS = ['#0D9488', '#F59E0B', '#1A73E8', '#22C55E'];
const STAGE_BADGES = ['⌕', '✦', '∿', '✓'];
const STAGE_NAMES = ['CIRCUIT DIAGNOSTICS', 'COMPONENT REWORK', 'BENCH CALIBRATION', 'FINAL FUNCTION QA'];
const RING_SEGMENTS = 40;
const RING_SIZE = 92;
const RING_CENTER = RING_SIZE / 2;
const RING_RADIUS = 40;

const SECTOR_TONE: Record<number, { soft: string; label: string }> = {
  1: { soft: '#E5F4EE', label: 'REPAIR & BENCH LAB' },
  2: { soft: '#E6F0FB', label: 'PCB & EMS FACTORY' },
  3: { soft: '#ECEBFC', label: 'RF & COMMUNICATIONS' },
  4: { soft: '#E5F3F2', label: 'EMBEDDED & IoT' },
  5: { soft: '#EAEFFC', label: 'SEMICONDUCTOR FAB' }
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));
}

function WorkerStationNode({
  station, role, index, engineerId, engineerName, progress, isActive, isComplete,
  boostPercent, appActive, reducedMotion, onPress
}: {
  station: [string, string, string];
  role: Role;
  index: number;
  engineerId?: string;
  engineerName?: string;
  progress: number;
  isActive: boolean;
  isComplete: boolean;
  boostPercent: number;
  appActive: boolean;
  reducedMotion: boolean;
  onPress: () => void;
}) {
  const accent = STAGE_COLORS[index];
  const badgeGlyph = STAGE_BADGES[index];
  const assigned = Boolean(engineerId && engineerName);
  const breath = useRef(new Animated.Value(0)).current;
  const badgePulse = useRef(new Animated.Value(0)).current;
  const pressScale = useRef(new Animated.Value(1)).current;
  const ripple = useRef(new Animated.Value(0)).current;
  const completionFlash = useRef(new Animated.Value(0)).current;
  const ringProgress = useRef(new Animated.Value(progress)).current;
  const previousComplete = useRef(isComplete);

  useEffect(() => {
    if (!appActive || reducedMotion) {
      breath.setValue(0);
      badgePulse.setValue(0);
      return;
    }
    const breathing = Animated.loop(Animated.sequence([
      Animated.timing(breath, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(breath, { toValue: 0, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: true })
    ]));
    const badge = Animated.loop(Animated.sequence([
      Animated.timing(badgePulse, { toValue: 1, duration: isActive ? 620 : 1250, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(badgePulse, { toValue: 0, duration: isActive ? 620 : 1250, easing: Easing.inOut(Easing.quad), useNativeDriver: true })
    ]));
    breathing.start();
    badge.start();
    return () => { breathing.stop(); badge.stop(); };
  }, [appActive, reducedMotion, isActive, breath, badgePulse]);

  useEffect(() => {
    if (!appActive || reducedMotion) {
      ringProgress.setValue(progress);
      return;
    }
    const animation = Animated.timing(ringProgress, {
      toValue: clamp(progress, 0, 100),
      duration: 860,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true
    });
    animation.start();
    return () => animation.stop();
  }, [progress, appActive, reducedMotion, ringProgress]);

  useEffect(() => {
    if (isComplete && !previousComplete.current && appActive && !reducedMotion) {
      pressScale.setValue(1);
      Animated.sequence([
        Animated.timing(completionFlash, { toValue: 1, duration: 90, useNativeDriver: true }),
        Animated.timing(completionFlash, { toValue: 0, duration: 360, useNativeDriver: true }),
        Animated.spring(pressScale, { toValue: 1.08, speed: 24, bounciness: 7, useNativeDriver: true }),
        Animated.spring(pressScale, { toValue: 1, speed: 22, bounciness: 5, useNativeDriver: true })
      ]).start();
    }
    previousComplete.current = isComplete;
  }, [isComplete, appActive, reducedMotion, pressScale, completionFlash]);

  const avatarScale = breath.interpolate({ inputRange: [0, 1], outputRange: [1, isActive ? 1.03 : 1.005] });
  const badgeScale = badgePulse.interpolate({ inputRange: [0, 1], outputRange: [0.88, isActive ? 1.12 : 1.04] });
  const badgeOpacity = badgePulse.interpolate({ inputRange: [0, 1], outputRange: [isActive ? 0.66 : 0.35, 1] });
  const badgeRotate = badgePulse.interpolate({ inputRange: [0, 1], outputRange: index === 0 ? ['-18deg', '18deg'] : index === 1 ? ['-7deg', '7deg'] : ['0deg', '0deg'] });
  const badgeTranslateY = badgePulse.interpolate({ inputRange: [0, 1], outputRange: index === 2 ? [1, -2] : [0, 0] });
  const idleRingOpacity = badgePulse.interpolate({ inputRange: [0, 1], outputRange: [0.42, 0.72] });
  const flashOpacity = completionFlash.interpolate({ inputRange: [0, 1], outputRange: [0, 0.95] });
  const rippleScale = ripple.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1.95] });
  const rippleOpacity = ripple.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.52, 0] });
  const status = isComplete ? 'COMPLETE' : isActive ? 'WORKING' : 'WAITING FOR INPUT';
  const statusColor = isActive ? accent : isComplete ? '#15803D' : '#8291A3';
  const ringColor = accent;

  const handlePress = () => {
    if (!reducedMotion) {
      pressScale.setValue(1);
      Animated.sequence([
        Animated.spring(pressScale, { toValue: 0.94, speed: 38, bounciness: 3, useNativeDriver: true }),
        Animated.spring(pressScale, { toValue: 1.05, speed: 24, bounciness: 8, useNativeDriver: true }),
        Animated.spring(pressScale, { toValue: 1, speed: 26, bounciness: 5, useNativeDriver: true })
      ]).start();
      ripple.setValue(0);
      Animated.timing(ripple, { toValue: 1, duration: 520, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
    }
    onPress();
  };

  return (
    <View style={[styles.nodeCard, isActive && styles.nodeCardActive, isComplete && styles.nodeCardComplete]}>
      <Pressable accessibilityRole="button" accessibilityLabel={'Boost ' + station[1]} onPress={handlePress} style={styles.nodePressable}>
        <Animated.View style={[styles.nodeMotion, { transform: [{ scale: pressScale }] }]}>
          <View style={styles.ringWrap}>
            <Animated.View style={[styles.ringTicksWrap, { opacity: isActive || isComplete ? 1 : idleRingOpacity }]}>
            {Array.from({ length: RING_SEGMENTS }, (_, segment) => {
              const angle = segment / RING_SEGMENTS * Math.PI * 2 - Math.PI / 2;
              const left = RING_CENTER + Math.cos(angle) * RING_RADIUS - 2;
              const top = RING_CENTER + Math.sin(angle) * RING_RADIUS - 3.5;
              const segmentStart = segment / RING_SEGMENTS * 100;
              const segmentEnd = (segment + 1) / RING_SEGMENTS * 100;
              const inputRange = segment === 0
                ? [0, segmentEnd]
                : [segmentStart - 0.001, segmentStart, segmentEnd];
              const outputRange = segment === 0 ? [0, 1] : [0, 0, 1];
              const fillOpacity = ringProgress.interpolate({
                inputRange,
                outputRange,
                extrapolate: 'clamp'
              });
              return (
                <View key={segment} style={[
                  styles.ringSegment,
                  {
                    left,
                    top,
                    backgroundColor: '#DCE5ED',
                    transform: [{ rotate: (segment / RING_SEGMENTS * 360 + 90) + 'deg' }]
                  }
                ]}>
                  <Animated.View style={[styles.ringSegmentFill, { backgroundColor: ringColor, opacity: fillOpacity }]} />
                </View>
              );
            })}
            </Animated.View>
            <Animated.View pointerEvents="none" style={[styles.completeGlow, { borderColor: accent, opacity: flashOpacity }]} />
            <View style={styles.avatarDisc}>
              <Animated.View style={[styles.avatarMotion, { transform: [{ scale: avatarScale }] }]}>
                {assigned
                  ? <Image source={ARTWORK.engineers[engineerId as string]} style={styles.avatarImage} resizeMode="contain" />
                  : <Text style={styles.fallbackAvatar}>{ROLE_ICON[role]}</Text>}
              </Animated.View>
            </View>
            {!reducedMotion && (
              <Animated.View style={[styles.rippleRing, { borderColor: accent, opacity: rippleOpacity, transform: [{ scale: rippleScale }] }]} />
            )}
            <Animated.View style={[
              styles.statusBadge,
              { backgroundColor: isComplete ? '#DCFCE7' : '#FFFFFF', borderColor: accent, opacity: badgeOpacity, transform: [{ scale: badgeScale }, { rotate: badgeRotate }, { translateY: badgeTranslateY }] }
            ]}>
              <Text style={[styles.statusBadgeText, { color: isComplete ? '#15803D' : accent }]}>{isComplete ? '✓' : badgeGlyph}</Text>
            </Animated.View>
          </View>
          <Text numberOfLines={2} style={styles.nodeTitle}>{station[1] || STAGE_NAMES[index]}</Text>
          <Text numberOfLines={1} style={styles.nodeEngineer}>{engineerName || (role + ' specialist')}</Text>
          <View style={styles.nodeProgressRow}>
            <Text style={[styles.nodePercent, { color: statusColor }]}>{Math.round(progress)}%</Text>
            <Text style={[styles.nodeStatus, { color: statusColor }]}>{status}</Text>
          </View>
          <Text style={[styles.nodeBoostHint, { color: accent }]}>TAP TO BOOST · +{Math.round(boostPercent)}%</Text>
        </Animated.View>
      </Pressable>
    </View>
  );
}

function QueueDot({ index, appActive, reducedMotion }: { index: number; appActive: boolean; reducedMotion: boolean }) {
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!appActive || reducedMotion) { pulse.setValue(0); return; }
    const loop = Animated.loop(Animated.sequence([
      Animated.delay(index * 150),
      Animated.timing(pulse, { toValue: 1, duration: 480, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0, duration: 480, useNativeDriver: true })
    ]));
    loop.start();
    return () => loop.stop();
  }, [appActive, reducedMotion, index, pulse]);
  const opacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] });
  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.82, 1.2] });
  return <Animated.View style={[styles.queueDot, { opacity, transform: [{ scale }] }]} />;
}

function FlowConnector({ visible, vertical = false, direction = 'right' }: {
  visible: boolean; vertical?: boolean; direction?: 'right' | 'left' | 'down';
}) {
  if (vertical) {
    return (
      <View style={styles.verticalConnector}>
        {visible && <View style={styles.verticalDash}><Text style={styles.downChevron}>⌄</Text></View>}
      </View>
    );
  }
  return (
    <View style={styles.horizontalConnector}>
      {visible && <>
        <View style={styles.horizontalDash} />
        <Text style={styles.flowChevron}>{direction === 'left' ? '‹' : '›'}</Text>
      </>}
    </View>
  );
}

function BoardToken({
  index, width, height, duration, appActive, reducedMotion
}: {
  index: number;
  width: number;
  height: number;
  duration: number;
  appActive: boolean;
  reducedMotion: boolean;
}) {
  const travel = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    travel.setValue(0);
    if (!appActive || reducedMotion || width <= 0 || height <= 0) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.delay(index * 1650),
      Animated.timing(travel, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: true })
    ]));
    loop.start();
    return () => { loop.stop(); travel.stopAnimation(); };
  }, [appActive, reducedMotion, width, height, duration, index, travel]);

  const topY = Math.min(108, height * 0.27);
  const bottomY = Math.min(274, height * 0.68);
  const trayY = Math.max(bottomY + 42, height + 24);
  const inputRange = [0, 0.18, 0.38, 0.56, 0.76, 0.91, 1];
  const x = travel.interpolate({
    inputRange,
    outputRange: [width * 0.04, width * 0.23, width * 0.77, width * 0.77, width * 0.23, width * 0.34, width * 0.5],
    extrapolate: 'clamp'
  });
  const y = travel.interpolate({
    inputRange,
    outputRange: [18, topY, topY, bottomY, bottomY, trayY, trayY],
    extrapolate: 'clamp'
  });
  return (
    <Animated.View pointerEvents="none" style={[styles.boardToken, { opacity: appActive && !reducedMotion ? 0.98 : 0, transform: [{ translateX: x }, { translateY: y }] }]}>
      <Text style={styles.boardTokenMark}>▦</Text>
      <View style={styles.boardTokenPads}><View /><View /><View /></View>
    </Animated.View>
  );
}

function DispatchLotTray({
  progressFraction, boardsPerBatch, totalDispatches, totalBoards, payoutLabel,
  appActive, reducedMotion, onPress
}: {
  progressFraction: number;
  boardsPerBatch: number;
  totalDispatches: number;
  totalBoards: number;
  payoutLabel: string;
  appActive: boolean;
  reducedMotion: boolean;
  onPress: () => void;
}) {
  const [celebrating, setCelebrating] = useState(false);
  const previousDispatches = useRef(totalDispatches);
  const trayScale = useRef(new Animated.Value(1)).current;
  const payoutMotion = useRef(new Animated.Value(0)).current;
  const pressPulse = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const slotCount = Math.max(1, Math.min(24, Math.round(boardsPerBatch)));
  const boardsPerSlot = Math.ceil(boardsPerBatch / slotCount);
  const filledSlots = celebrating ? slotCount : Math.floor(clamp(progressFraction, 0, 0.9999) * slotCount);
  const displayedBoards = celebrating ? boardsPerBatch : Math.min(boardsPerBatch, Math.floor(clamp(progressFraction, 0, 0.9999) * boardsPerBatch));

  useEffect(() => {
    if (totalDispatches > previousDispatches.current) {
      previousDispatches.current = totalDispatches;
      setCelebrating(true);
      trayScale.setValue(1);
      payoutMotion.setValue(0);
      if (appActive && !reducedMotion) {
        Animated.sequence([
          Animated.spring(trayScale, { toValue: 1.035, speed: 22, bounciness: 7, useNativeDriver: true }),
          Animated.spring(trayScale, { toValue: 1, speed: 20, bounciness: 4, useNativeDriver: true })
        ]).start();
        Animated.timing(payoutMotion, { toValue: 1, duration: 950, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
      }
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCelebrating(false), 1050);
    } else {
      previousDispatches.current = totalDispatches;
    }
  }, [totalDispatches, appActive, reducedMotion, trayScale, payoutMotion]);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const payoutOpacity = payoutMotion.interpolate({ inputRange: [0, 0.12, 0.78, 1], outputRange: [0, 1, 1, 0] });
  const payoutY = payoutMotion.interpolate({ inputRange: [0, 1], outputRange: [12, -22] });
  const trayRippleScale = pressPulse.interpolate({ inputRange: [0, 1], outputRange: [0.75, 1.5] });
  const trayRippleOpacity = pressPulse.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0] });

  const handleTrayPress = () => {
    if (!reducedMotion) {
      pressPulse.setValue(0);
      Animated.timing(pressPulse, { toValue: 1, duration: 460, useNativeDriver: true }).start();
    }
    onPress();
  };

  return (
    <Animated.View style={[styles.dispatchTray, { transform: [{ scale: trayScale }] }]}>
      <Pressable onPress={handleTrayPress} accessibilityRole="button" accessibilityLabel="Dispatch lot tray">
        <View style={styles.trayHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.trayEyebrow}>DISPATCH LOT</Text>
            <Text style={styles.trayCount}>{displayedBoards}/{boardsPerBatch} <Text style={styles.trayUnits}>BOARDS</Text></Text>
          </View>
          <View style={styles.trayRight}>
            <Text style={styles.trayStatus}>{celebrating ? 'LOT SHIPPED' : 'READY FOR QA RELEASE'}</Text>
            <Text style={styles.trayTap}>{boardsPerSlot > 1 ? boardsPerSlot + " BOARDS / SLOT" : "TAP · LOT STATUS"}</Text>
          </View>
        </View>
        <View style={styles.slotGrid}>
          {Array.from({ length: slotCount }, (_, slot) => {
            const filled = slot < filledSlots;
            return (
              <View key={slot} style={[styles.lotSlot, filled && styles.lotSlotFilled]}>
                {filled ? <Text style={styles.slotBoard}>▦</Text> : <View style={styles.emptySlotDot} />}
              </View>
            );
          })}
        </View>
        <View style={styles.trayFooter}>
          <Text style={styles.trayFooterText}>{totalDispatches} batches dispatched</Text>
          <Text style={styles.trayFooterDivider}>·</Text>
          <Text style={styles.trayFooterText}>{totalBoards} boards inspected</Text>
        </View>
      </Pressable>
      {!reducedMotion && (
        <Animated.View pointerEvents="none" style={[styles.trayRipple, { opacity: trayRippleOpacity, transform: [{ scale: trayRippleScale }] }]} />
      )}
      {celebrating && (
        <Animated.View pointerEvents="none" style={[styles.payoutPill, { opacity: reducedMotion ? 1 : payoutOpacity, transform: [{ translateY: reducedMotion ? 0 : payoutY }] }]}>
          <Text style={styles.payoutMain}>{payoutLabel}</Text>
          <Text style={styles.payoutXp}>+18 XP</Text>
        </Animated.View>
      )}
    </Animated.View>
  );
}

export function ProductionFloorScene(props: Props) {
  const {
    facilityName, sector, production, activeTeam, engineerIds, unitPaths, batchProgress,
    capacity, boardsPerBatch, totalDispatches, boardsInspected, payoutLabel, stationBoostPercent,
    productionSpeed, speedBoostActive, appActive, onStationPress, onTrayPress
  } = props;
  const [reducedMotion, setReducedMotion] = useState(false);
  const [workcellSize, setWorkcellSize] = useState({ width: 0, height: 0 });
  const [dispatchFlash, setDispatchFlash] = useState(false);
  const previousDispatches = useRef(totalDispatches);
  const dispatchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tone = SECTOR_TONE[sector] || SECTOR_TONE[1];
  const safeCapacity = Math.max(1, capacity);
  const progressFraction = clamp(batchProgress / safeCapacity, 0, 1);
  const overallProgress = progressFraction * 100;
  const activeStage = Math.min(3, Math.floor(overallProgress / 25));
  const workers = STAGE_ROLES.map((role) => {
    const id = activeTeam[role];
    const engineer = id && engineerIds.includes(id) ? ENGINEERS.find(item => item.id === id) : undefined;
    return { role, id: engineer?.id, name: engineer?.name };
  });
  const speedFactor = clamp(productionSpeed * (speedBoostActive ? 2 : 1), 1, 3.5);
  const boardDuration = Math.round(13500 / speedFactor);

  useEffect(() => {
    if (totalDispatches > previousDispatches.current) {
      previousDispatches.current = totalDispatches;
      setDispatchFlash(true);
      if (dispatchTimer.current) clearTimeout(dispatchTimer.current);
      dispatchTimer.current = setTimeout(() => setDispatchFlash(false), 700);
    } else {
      previousDispatches.current = totalDispatches;
    }
  }, [totalDispatches]);

  useEffect(() => () => { if (dispatchTimer.current) clearTimeout(dispatchTimer.current); }, []);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then(value => {
      if (mounted) setReducedMotion(value);
    }).catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReducedMotion);
    return () => { mounted = false; subscription.remove(); };
  }, []);

  const handleWorkcellLayout = (event: { nativeEvent: { layout: { width: number; height: number } } }) => {
    const { width, height } = event.nativeEvent.layout;
    setWorkcellSize(previous => (
      Math.abs(previous.width - width) < 1 && Math.abs(previous.height - height) < 1
        ? previous
        : { width, height }
    ));
  };

  return (
    <ImageBackground
      source={ARTWORK.backgrounds.floorTile}
      resizeMode="repeat"
      imageStyle={{ opacity: 0.10 }}
      style={[styles.scene, { backgroundColor: tone.soft }]}
    >
      <View style={styles.incomingStrip}>
        <View style={{ flex: 1 }}>
          <Text style={styles.incomingEyebrow}>INCOMING QUEUE</Text>
          <Text numberOfLines={1} style={styles.incomingTitle}>{production.intakeLabel}</Text>
        </View>
        <View style={styles.queueStatus}>
          <View style={styles.queueDots}>
            <QueueDot index={0} appActive={appActive} reducedMotion={reducedMotion} />
            <QueueDot index={1} appActive={appActive} reducedMotion={reducedMotion} />
            <QueueDot index={2} appActive={appActive} reducedMotion={reducedMotion} />
          </View>
          <Text style={styles.queueStatusText}>QUEUE ACTIVE</Text>
        </View>
      </View>

      <Image
        source={ARTWORK.floors[sector] || ARTWORK.floors[1]}
        style={styles.environment}
        resizeMode="cover"
        accessibilityIgnoresInvertColors
      />

      <View style={styles.workcell} onLayout={handleWorkcellLayout}>
        <View style={styles.pipelineRow}>
          <WorkerStationNode
            station={production.stations[0]}
            role={workers[0].role}
            index={0}
            engineerId={workers[0].id}
            engineerName={workers[0].name}
            progress={clamp((overallProgress - 0) * 4, 0, 100)}
            isActive={activeStage === 0}
            isComplete={activeStage > 0}
            boostPercent={stationBoostPercent}
            appActive={appActive}
            reducedMotion={reducedMotion}
            onPress={() => onStationPress(production.stations[0][1])}
          />
          <FlowConnector visible={unitPaths} direction="right" />
          <WorkerStationNode
            station={production.stations[1]}
            role={workers[1].role}
            index={1}
            engineerId={workers[1].id}
            engineerName={workers[1].name}
            progress={clamp((overallProgress - 25) * 4, 0, 100)}
            isActive={activeStage === 1}
            isComplete={activeStage > 1}
            boostPercent={stationBoostPercent}
            appActive={appActive}
            reducedMotion={reducedMotion}
            onPress={() => onStationPress(production.stations[1][1])}
          />
        </View>

        <View style={styles.verticalRouteRow}>
          <FlowConnector visible={unitPaths} vertical />
        </View>

        <View style={styles.pipelineRow}>
          <WorkerStationNode
            station={production.stations[3]}
            role={workers[3].role}
            index={3}
            engineerId={workers[3].id}
            engineerName={workers[3].name}
            progress={dispatchFlash ? 100 : clamp((overallProgress - 75) * 4, 0, 100)}
            isActive={activeStage === 3 && overallProgress < 100 && !dispatchFlash}
            isComplete={dispatchFlash || overallProgress >= 100}
            boostPercent={stationBoostPercent}
            appActive={appActive}
            reducedMotion={reducedMotion}
            onPress={() => onStationPress(production.stations[3][1])}
          />
          <FlowConnector visible={unitPaths} direction="left" />
          <WorkerStationNode
            station={production.stations[2]}
            role={workers[2].role}
            index={2}
            engineerId={workers[2].id}
            engineerName={workers[2].name}
            progress={clamp((overallProgress - 50) * 4, 0, 100)}
            isActive={activeStage === 2}
            isComplete={activeStage > 2}
            boostPercent={stationBoostPercent}
            appActive={appActive}
            reducedMotion={reducedMotion}
            onPress={() => onStationPress(production.stations[2][1])}
          />
        </View>

        <View style={styles.exitRouteRow}>
          {unitPaths && <View style={styles.exitRoute}><Text style={styles.downChevron}>⌄</Text></View>}
        </View>

        {workcellSize.width > 0 && workcellSize.height > 0 && [0, 1, 2].map(index => (
          <BoardToken
            key={index}
            index={index}
            width={workcellSize.width}
            height={workcellSize.height}
            duration={boardDuration}
            appActive={appActive}
            reducedMotion={reducedMotion}
          />
        ))}
      </View>

      <DispatchLotTray
        progressFraction={progressFraction}
        boardsPerBatch={boardsPerBatch}
        totalDispatches={totalDispatches}
        totalBoards={boardsInspected}
        payoutLabel={payoutLabel}
        appActive={appActive}
        reducedMotion={reducedMotion}
        onPress={onTrayPress}
      />
      <Text style={styles.lineHint}>{facilityName} · {tone.label} · {Math.round(overallProgress)}% batch progress</Text>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  scene: {
    borderWidth: 1,
    borderColor: '#C9D9E6',
    borderRadius: 15,
    padding: 9,
    gap: 8,
    overflow: 'hidden'
  },
  environment: {
    width: '100%',
    height: undefined,
    aspectRatio: 4,
    borderRadius: 10
  },
  incomingStrip: {
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 3
  },
  incomingEyebrow: { fontSize: 7, fontWeight: '900', letterSpacing: 0.8, color: '#5E748A' },
  incomingTitle: { fontSize: 9, fontWeight: '900', color: '#1C344E', marginTop: 2 },
  queueStatus: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  queueDots: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  queueDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#22C55E' },
  queueStatusText: { fontSize: 7, fontWeight: '900', color: '#15803D' },
  workcell: { position: 'relative', gap: 4, paddingVertical: 1 },
  pipelineRow: { flexDirection: 'row', alignItems: 'stretch', justifyContent: 'space-between', minHeight: 147 },
  nodeCard: {
    width: '45.5%',
    minWidth: 0,
    minHeight: 144,
    paddingVertical: 7,
    paddingHorizontal: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#D7E2EC',
    backgroundColor: 'rgba(255,255,255,0.86)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2
  },
  nodeCardActive: { borderWidth: 1.5, borderColor: '#9BB9D2', backgroundColor: 'rgba(255,255,255,0.96)' },
  nodeCardComplete: { borderColor: '#B8DEC6' },
  nodePressable: { width: '100%', alignItems: 'center' },
  nodeMotion: { width: '100%', alignItems: 'center' },
  ringWrap: { width: RING_SIZE, height: RING_SIZE, alignItems: 'center', justifyContent: 'center', marginBottom: 3 },
  ringTicksWrap: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  completeGlow: { position: 'absolute', width: 68, height: 68, borderRadius: 36, borderWidth: 3 },
  ringSegment: { position: 'absolute', width: 4, height: 7, borderRadius: 3, overflow: 'hidden' },
  ringSegmentFill: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: 3 },
  avatarDisc: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: '#243B52',
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 2
  },
  avatarMotion: { width: 50, height: 50, alignItems: 'center', justifyContent: 'center' },
  avatarImage: { width: 49, height: 49 },
  fallbackAvatar: { fontSize: 30, fontWeight: '900', color: '#36556F' },
  rippleRing: { position: 'absolute', width: 68, height: 68, borderRadius: 36, borderWidth: 2 },
  statusBadge: {
    position: 'absolute',
    top: 3,
    right: 1,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1E293B',
    shadowOpacity: 0.16,
    shadowRadius: 3,
    elevation: 3
  },
  statusBadgeText: { fontSize: 12, fontWeight: '900' },
  nodeTitle: { width: '100%', minHeight: 24, fontSize: 8, lineHeight: 11, fontWeight: '900', color: '#223B55', textAlign: 'center', marginTop: 2 },
  nodeEngineer: { width: '100%', fontSize: 7, lineHeight: 9, color: '#687D91', textAlign: 'center' },
  nodeProgressRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', gap: 5, marginTop: 2 },
  nodePercent: { fontSize: 13, lineHeight: 16, fontWeight: '900', fontVariant: ['tabular-nums'] },
  nodeStatus: { fontSize: 6, fontWeight: '900', letterSpacing: 0.4 },
  nodeBoostHint: { marginTop: 3, fontSize: 6, fontWeight: '900', letterSpacing: 0.2 },
  horizontalConnector: { width: '9%', alignItems: 'center', justifyContent: 'center', position: 'relative' },
  horizontalDash: { position: 'absolute', left: 0, right: 0, top: '50%', borderTopWidth: 2, borderStyle: 'dashed', borderColor: '#7B91A6' },
  flowChevron: { fontSize: 20, fontWeight: '900', color: '#58718A', backgroundColor: '#EDF4F9', overflow: 'hidden' },
  verticalConnector: { height: 21, width: '9%', alignItems: 'center', justifyContent: 'center' },
  verticalRouteRow: { height: 20, alignItems: 'flex-end', justifyContent: 'center', paddingRight: '9%' },
  verticalDash: { height: 20, borderLeftWidth: 2, borderStyle: 'dashed', borderColor: '#7B91A6', alignItems: 'center', justifyContent: 'flex-end' },
  downChevron: { position: 'absolute', bottom: -6, left: -7, fontSize: 15, color: '#58718A', backgroundColor: '#EDF4F9', fontWeight: '900' },
  exitRouteRow: { height: 15, alignItems: 'flex-start', paddingLeft: '20%' },
  exitRoute: { height: 15, borderLeftWidth: 2, borderStyle: 'dashed', borderColor: '#7B91A6', alignItems: 'center', justifyContent: 'flex-end' },
  boardToken: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: 17,
    height: 12,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: '#36835D',
    backgroundColor: '#BDE8CC',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 1,
    zIndex: 1,
    elevation: 1
  },
  boardTokenMark: { fontSize: 7, lineHeight: 8, fontWeight: '900', color: '#246447' },
  boardTokenPads: { flexDirection: 'row', gap: 1 },
  dispatchTray: {
    position: 'relative',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#BED5C8',
    padding: 8,
    backgroundColor: 'rgba(250,255,251,0.94)',
    overflow: 'visible'
  },
  trayHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  trayEyebrow: { fontSize: 7, fontWeight: '900', letterSpacing: 0.8, color: '#527365' },
  trayCount: { fontSize: 15, fontWeight: '900', color: '#174B34', marginTop: 1 },
  trayUnits: { fontSize: 7, fontWeight: '900', color: '#527365' },
  trayRight: { alignItems: 'flex-end', gap: 2 },
  trayStatus: { fontSize: 7, fontWeight: '900', color: '#15803D', textAlign: 'right' },
  trayTap: { fontSize: 6, fontWeight: '800', color: '#7B8D85' },
  slotGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 7, marginBottom: 6 },
  lotSlot: {
    width: 17,
    height: 15,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#C9D8D0',
    backgroundColor: '#F3F8F4',
    alignItems: 'center',
    justifyContent: 'center'
  },
  lotSlotFilled: { backgroundColor: '#DCFCE7', borderColor: '#5AA879' },
  slotBoard: { fontSize: 9, color: '#15803D', fontWeight: '900' },
  emptySlotDot: { width: 3, height: 3, borderRadius: 2, backgroundColor: '#B6C8BD' },
  trayFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  trayFooterText: { fontSize: 7, fontWeight: '800', color: '#617C6F' },
  trayFooterDivider: { fontSize: 8, color: '#94A3A0' },
  trayRipple: { position: 'absolute', left: 10, right: 10, top: 7, bottom: 7, borderWidth: 2, borderColor: '#22C55E', borderRadius: 9 },
  payoutPill: {
    position: 'absolute',
    alignSelf: 'center',
    top: 0,
    zIndex: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#D6C18A',
    backgroundColor: '#FFF9E8',
    shadowColor: '#1E293B',
    shadowOpacity: 0.18,
    shadowRadius: 6,
    elevation: 6
  },
  payoutMain: { fontSize: 10, fontWeight: '900', color: '#165B3A' },
  payoutXp: { fontSize: 9, fontWeight: '900', color: '#9A6812' },
  lineHint: { fontSize: 7, fontWeight: '800', color: '#74869A', textAlign: 'right' }
});
