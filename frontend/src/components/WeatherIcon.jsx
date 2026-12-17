import { Cloud, CloudFog, CloudLightning, CloudRain, CloudSun, Sun } from 'lucide-react';
import React from 'react';

const ICONS = { sun: Sun, 'cloud-sun': CloudSun, cloud: Cloud, fog: CloudFog, rain: CloudRain, storm: CloudLightning };

export default function WeatherIcon({ name, className }) {
  const Icon = ICONS[name] || Cloud;
  return <Icon className={className} aria-hidden="true" />;
}
