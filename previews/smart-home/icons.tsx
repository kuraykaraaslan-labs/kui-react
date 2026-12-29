import type { CSSProperties } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { cn } from '@/libs/utils/cn';
import {
  faAlignLeft, faArrowTrendUp, faBarsProgress, faBatteryHalf, faBell, faBolt, faCarSide, faChartArea, faChartColumn, faChartLine, faChartPie,
  faChartSimple, faCheck, faCircleCheck, faCircleDot, faCircleExclamation, faCircleInfo, faCirclePlay, faCircleXmark, faCloudSun, faDroplet, faFan,
  faFire, faGauge, faGaugeHigh, faGaugeSimple, faHashtag, faHouse, faLeaf, faLightbulb, faList, faLock, faMoon, faPause, faPlay, faPowerOff, faRotate,
  faSliders, faSolarPanel, faSun, faTable, faTemperatureHalf, faTimeline, faToggleOn, faTriangleExclamation, faWater,
} from '@fortawesome/free-solid-svg-icons';

const ICONS = Object.fromEntries([
  faAlignLeft, faArrowTrendUp, faBarsProgress, faBatteryHalf, faBell, faBolt, faCarSide, faChartArea, faChartColumn, faChartLine, faChartPie,
  faChartSimple, faCheck, faCircleCheck, faCircleDot, faCircleExclamation, faCircleInfo, faCirclePlay, faCircleXmark, faCloudSun, faDroplet, faFan,
  faFire, faGauge, faGaugeHigh, faGaugeSimple, faHashtag, faHouse, faLeaf, faLightbulb, faList, faLock, faMoon, faPause, faPlay, faPowerOff, faRotate,
  faSliders, faSolarPanel, faSun, faTable, faTemperatureHalf, faTimeline, faToggleOn, faTriangleExclamation, faWater,
].flatMap((icon) => [icon.iconName, ...icon.icon[2].filter((a): a is string => typeof a === 'string')].map((name) => [name, icon])));

/** 'fas fa-bell' → the bell; a name this preview does not carry draws nothing. */
export function renderIcon(name: string, props: { className?: string; style?: CSSProperties }) {
  const key = name.split(/\s+/).find((p) => p.startsWith('fa-') && p !== 'fa-solid')?.slice(3) ?? '';
  const icon = ICONS[key];
  return icon ? (
    <span className={cn('inline-flex items-center justify-center', props.className)} style={props.style}>
      <FontAwesomeIcon icon={icon} className="h-full w-full" aria-hidden="true" />
    </span>
  ) : null;
}
