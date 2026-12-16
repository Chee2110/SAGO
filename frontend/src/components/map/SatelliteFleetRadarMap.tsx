'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import type {
  Map as LeafletMap,
  LayerGroup as LeafletLayerGroup,
  TileLayer as LeafletTileLayer,
} from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Compass,
  Layers,
  Maximize2,
  Plus,
  Minus,
  Crosshair,
  Globe2,
  Radar,
  Box,
  MapPin,
} from 'lucide-react';

export interface RadarVehicleItem {
  id: string;
  plate: string;
  type?: string;
  driver: string;
  route: string;
  speed?: number;
  speedKmh?: number;
  eta: string;
  status: string;
  loadPercent?: number;
  cargoLoadPercent?: number;
  fuelLevel?: number;
  temp?: string;
  lat?: string | number;
  lng?: string | number;
  xPercent?: number;
  yPercent?: number;
  tripCode: string;
  alert?: string | null;
}

interface SatelliteFleetRadarMapProps {
  vehicles: RadarVehicleItem[];
  selectedId?: string;
  selectedVehicleId?: string;
  onSelect?: (id: string) => void;
  onSelectVehicle?: (id: string) => void;
  heightClass?: string;
  compact?: boolean;
  defaultZoom?: number;
  center?: [number, number];
}

// Tọa độ GPS thực tế cho Đội xe Nội địa
const VEHICLE_GPS: Record<string, { lat: number; lng: number }> = {
  'V-01': { lat: 10.905, lng: 106.768 }, // 51C-889.12: Mỹ Phước – Tân Vạn -> Sóng Thần 2
  'V-02': { lat: 10.802, lng: 106.805 }, // 51C-982.15: Cầu Phú Mỹ -> Phà Cát Lái / Nhơn Trạch
  'V-03': { lat: 11.005, lng: 106.655 }, // 61C-452.89: Đại lộ Bình Dương (QL13) -> Mỹ Phước 3
  'V-04': { lat: 10.928, lng: 106.868 }, // 60C-119.88: Xa lộ Hà Nội -> KCN Amata Biên Hòa
  'V-05': { lat: 10.935, lng: 106.648 }, // 29H-774.20: Cửa xuất B2 Kho VSIP
  'VEH-01': { lat: 10.905, lng: 106.768 },
  'VEH-02': { lat: 10.802, lng: 106.805 },
  'VEH-03': { lat: 11.005, lng: 106.655 },
  'VEH-04': { lat: 10.928, lng: 106.868 },
  'VEH-05': { lat: 10.935, lng: 106.648 },
  'pin-1': { lat: 10.812, lng: 106.822 },
  'pin-2': { lat: 10.982, lng: 106.692 },
  'pin-3': { lat: 10.822, lng: 106.642 },
};

// Các Trạm Nhà máy & Kho trong nước (Việt Nam)
const DOMESTIC_HUBS = [
  {
    id: 'vsip',
    name: 'Nhà máy & Kho Trung tâm VSIP',
    lat: 10.952,
    lng: 106.712,
    type: 'hq' as const,
  },
  {
    id: 'mp3',
    name: 'KCN Mỹ Phước 3 • Bình Dương',
    lat: 11.038,
    lng: 106.645,
    type: 'hub' as const,
  },
  {
    id: 'amata',
    name: 'KCN Amata • Biên Hòa',
    lat: 10.962,
    lng: 106.875,
    type: 'hub' as const,
  },
  {
    id: 'songthan',
    name: 'KCN Sóng Thần 2',
    lat: 10.865,
    lng: 106.752,
    type: 'hub' as const,
  },
  {
    id: 'catlai',
    name: 'Phà Cát Lái / KCN Nhơn Trạch',
    lat: 10.772,
    lng: 106.858,
    type: 'alert' as const,
  },
  {
    id: 'hcmc',
    name: 'Cảng Cát Lái • TP.HCM',
    lat: 10.778,
    lng: 106.695,
    type: 'port' as const,
  },
  {
    id: 'danang',
    name: 'Kho Trung chuyển Đà Nẵng',
    lat: 16.054,
    lng: 108.202,
    type: 'hub' as const,
  },
  {
    id: 'haiphong',
    name: 'Cảng Đình Vũ • Hải Phòng & Kho Bắc Ninh',
    lat: 20.844,
    lng: 106.688,
    type: 'port' as const,
  },
];

// Các Cảng Quốc tế & Đội Tàu Xuất Khẩu Kết Cấu Thép Toàn Cầu (Hiện rõ khi thu nhỏ quy mô Thế Giới)
const GLOBAL_EXPORT_HUBS = [
  {
    id: 'singapore',
    name: 'Cảng Trung chuyển Singapore',
    country: 'Đông Nam Á',
    lat: 1.29,
    lng: 103.85,
    vessel: 'Tàu SAGO ASEAN 08 • 420 Tấn dầm H',
  },
  {
    id: 'tokyo',
    name: 'Cảng Tokyo & Yokohama',
    country: 'Nhật Bản',
    lat: 35.62,
    lng: 139.78,
    vessel: 'Tàu SAGO NIPPON 03 • 680 Tấn kết cấu',
  },
  {
    id: 'busan',
    name: 'Cảng Busan (Nhập phôi thép POSCO)',
    country: 'Hàn Quốc',
    lat: 35.1,
    lng: 129.04,
    vessel: 'Tàu SAGO KOREA 05 • 1,200 Tấn cuộn cán nóng',
  },
  {
    id: 'sydney',
    name: 'Cảng Sydney & Melbourne',
    country: 'Úc (Australia)',
    lat: -33.86,
    lng: 151.2,
    vessel: 'Tàu SAGO OCEANIA 02 • 510 Tấn khung nhà xưởng',
  },
  {
    id: 'dubai',
    name: 'Cảng Jebel Ali • Dubai',
    country: 'Trung Đông',
    lat: 25.01,
    lng: 55.06,
    vessel: 'Tàu SAGO GULF 04 • 390 Tấn thép mạ kẽm',
  },
  {
    id: 'rotterdam',
    name: 'Cảng Rotterdam • Châu Âu',
    country: 'Hà Lan (EU)',
    lat: 51.92,
    lng: 4.47,
    vessel: 'Tàu SAGO EUROPA 01 • 850 Tấn kết cấu tiêu chuẩn EN',
  },
  {
    id: 'losangeles',
    name: 'Cảng Los Angeles • Long Beach',
    country: 'Hoa Kỳ (USA)',
    lat: 33.74,
    lng: -118.26,
    vessel: 'Tàu SAGO PACIFIC 09 • 920 Tấn dầm thép AISC',
  },
];

export default function SatelliteFleetRadarMap({
  vehicles,
  selectedId,
  selectedVehicleId,
  onSelect,
  onSelectVehicle,
  heightClass = 'h-[520px]',
  compact = false,
}: SatelliteFleetRadarMapProps) {
  const activeSelectedId = selectedVehicleId ?? selectedId ?? vehicles[0]?.id ?? '';

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<LeafletMap | null>(null);
  const baseTileRef = useRef<LeafletTileLayer | null>(null);
  const labelTileRef = useRef<LeafletTileLayer | null>(null);
  const routeLayerRef = useRef<LeafletLayerGroup | null>(null);
  const hubLayerRef = useRef<LeafletLayerGroup | null>(null);
  const vehicleLayerRef = useRef<LeafletLayerGroup | null>(null);

  const [mapReady, setMapReady] = useState(false);
  const [mapMode, setMapMode] = useState<'light' | 'street' | 'satellite'>('light');
  const [scaleScope, setScaleScope] = useState<'SOUTH' | 'VIETNAM' | 'WORLD'>('SOUTH');
  const [is3DTilt, setIs3DTilt] = useState<boolean>(false);
  const [showTrafficCorridors, setShowTrafficCorridors] = useState(true);
  const [showRadarSweep, setShowRadarSweep] = useState(true);
  const [currentZoom, setCurrentZoom] = useState<number>(11);

  const onSelectRef = useRef(onSelect);
  const onSelectVehicleRef = useRef(onSelectVehicle);
  useEffect(() => {
    onSelectRef.current = onSelect;
    onSelectVehicleRef.current = onSelectVehicle;
  }, [onSelect, onSelectVehicle]);

  const handleSelect = useCallback((id: string) => {
    if (onSelectVehicleRef.current) onSelectVehicleRef.current(id);
    if (onSelectRef.current) onSelectRef.current(id);
  }, []);

  const selectedVehicle = vehicles.find((v) => v.id === activeSelectedId) || vehicles[0];

  // 1. Khởi tạo Bản đồ Leaflet Toàn cầu (Zoom từ Cả Thế Giới z=2 tới Chi tiết Đường phố z=18)
  useEffect(() => {
    let isCancelled = false;

    async function initMap() {
      if (typeof window === 'undefined' || !mapContainerRef.current) return;
      const L = await import('leaflet');
      if (isCancelled || mapInstanceRef.current || !mapContainerRef.current) return;

      const map = L.map(mapContainerRef.current, {
        center: [10.905, 106.755],
        zoom: 11,
        minZoom: 2,
        maxZoom: 18,
        zoomControl: false,
        attributionControl: false,
        worldCopyJump: true,
      });

      mapInstanceRef.current = map;
      routeLayerRef.current = L.layerGroup().addTo(map);
      hubLayerRef.current = L.layerGroup().addTo(map);
      vehicleLayerRef.current = L.layerGroup().addTo(map);

      map.on('zoomend', () => {
        const z = map.getZoom();
        setCurrentZoom(z);
        if (z <= 4) {
          setScaleScope('WORLD');
        } else if (z <= 7) {
          setScaleScope('VIETNAM');
        } else {
          setScaleScope('SOUTH');
        }
      });

      setMapReady(true);
    }

    initMap();

    return () => {
      isCancelled = true;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // 2. Cập nhật Lớp Nền Bản đồ Toàn cầu (Nền Trắng Sáng 3D / Giao thông Thế giới / Vệ tinh Toàn cầu)
  useEffect(() => {
    if (!mapReady || !mapInstanceRef.current) return;

    async function updateTiles() {
      const L = await import('leaflet');
      const map = mapInstanceRef.current;
      if (!map) return;

      if (baseTileRef.current) {
        map.removeLayer(baseTileRef.current);
        baseTileRef.current = null;
      }
      if (labelTileRef.current) {
        map.removeLayer(labelTileRef.current);
        labelTileRef.current = null;
      }

      if (mapMode === 'light') {
        baseTileRef.current = L.tileLayer(
          'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
          { maxZoom: 18 }
        ).addTo(map);
        labelTileRef.current = L.tileLayer(
          'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
          { maxZoom: 18, opacity: 0.85 }
        ).addTo(map);
      } else if (mapMode === 'street') {
        baseTileRef.current = L.tileLayer(
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
          { maxZoom: 18 }
        ).addTo(map);
      } else {
        baseTileRef.current = L.tileLayer(
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
          { maxZoom: 18 }
        ).addTo(map);
        labelTileRef.current = L.tileLayer(
          'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
          { maxZoom: 18, opacity: 0.9 }
        ).addTo(map);
      }
    }

    updateTiles();
  }, [mapReady, mapMode]);

  // 3. Vẽ Tuyến Đường Vận Tải Nội Địa & Tuyến Hàng Hải Quốc Tế Toàn Cầu + Trạm Cảng / Nhà Máy 3D
  useEffect(() => {
    if (!mapReady || !mapInstanceRef.current) return;

    async function renderRoutesAndHubs() {
      const L = await import('leaflet');
      const routeGroup = routeLayerRef.current;
      const hubGroup = hubLayerRef.current;
      if (!routeGroup || !hubGroup) return;

      routeGroup.clearLayers();
      hubGroup.clearLayers();

      const vsipLatLng: [number, number] = [10.952, 106.712];
      const catLaiLatLng: [number, number] = [10.778, 106.695];

      // Vòng bán kính Radar trung tâm VSIP
      if (showRadarSweep) {
        L.circle(vsipLatLng, {
          radius: currentZoom <= 5 ? 180000 : currentZoom <= 8 ? 45000 : 8500,
          color: '#0284C7',
          weight: 1.5,
          dashArray: '6 6',
          fillColor: '#0EA5E9',
          fillOpacity: 0.1,
        }).addTo(routeGroup);
      }

      // Tuyến đường bộ nội địa & Tuyến hàng hải xuất khẩu toàn cầu
      if (showTrafficCorridors) {
        // Tuyến nội địa miền Nam
        const domesticRoutes: Array<{ to: [number, number]; color: string }> = [
          { to: [11.038, 106.645], color: '#0284C7' }, // VSIP -> Mỹ Phước 3
          { to: [10.962, 106.875], color: '#059669' }, // VSIP -> Amata Biên Hòa
          { to: [10.772, 106.858], color: '#E11D48' }, // VSIP -> Nhơn Trạch
          { to: [16.054, 108.202], color: '#2563EB' }, // VSIP -> Đà Nẵng
          { to: [20.844, 106.688], color: '#0284C7' }, // VSIP -> Hải Phòng / Bắc Ninh
        ];

        domesticRoutes.forEach((r) => {
          L.polyline([vsipLatLng, r.to], {
            color: r.color,
            weight: 2.2,
            opacity: 0.78,
            dashArray: '7 5',
          }).addTo(routeGroup);
        });

        // Tuyến hàng hải xuất khẩu kết cấu thép ra Toàn Thế Giới (Từ Cảng Cát Lái TP.HCM đi 5 châu lục)
        GLOBAL_EXPORT_HUBS.forEach((port) => {
          L.polyline([catLaiLatLng, [port.lat, port.lng]], {
            color: '#2563EB',
            weight: 2,
            opacity: 0.65,
            dashArray: '6 6',
          }).addTo(routeGroup);
        });
      }

      // Hiển thị các Trạm Nhà máy Nội địa (Thẻ trắng 3D nhỏ gọn, thoáng bản đồ)
      DOMESTIC_HUBS.forEach((hub) => {
        // Khi thu nhỏ ra toàn cầu (zoom <= 5), chỉ hiện Trụ sở chính VSIP & Cảng Hải Phòng để không bị chồng lấp
        if (currentZoom <= 5 && hub.id !== 'vsip' && hub.id !== 'haiphong') return;
        if (currentZoom <= 7 && hub.id !== 'vsip' && hub.id !== 'danang' && hub.id !== 'haiphong' && hub.id !== 'hcmc') return;

        const isHQ = hub.type === 'hq';
        const isAlert = hub.type === 'alert';
        const borderClass = isHQ
          ? 'border-blue-500 text-blue-950 ring-1 ring-blue-400/30'
          : isAlert
            ? 'border-rose-300 text-rose-800'
            : 'border-slate-300 text-slate-800';
        const dotColor = isHQ ? '#2563EB' : isAlert ? '#E11D48' : '#0284C7';

        const icon = L.divIcon({
          className: 'sago-clean-div-icon',
          iconSize: [0, 0],
          html: `
            <div style="transform: translate(-50%, -100%); display: inline-flex; flex-direction: column; align-items: center; pointer-events: none;">
              <div class="rounded-md bg-white/95 border ${borderClass}" style="padding: 1.5px 6px; white-space: nowrap; font-size: 8.5px; font-weight: 700; line-height: 1.2; box-shadow: 0 4px 10px rgba(15,23,42,0.1), 0 1px 0 #CBD5E1; display: flex; align-items: center; gap: 4px;">
                <span style="width: 5px; height: 5px; border-radius: 999px; background: ${dotColor}; display: inline-block;"></span>
                <span>${hub.name}</span>
              </div>
              <div style="width: 4px; height: 4px; border-radius: 999px; background: ${dotColor}; border: 1px solid #FFFFFF; margin-top: 1px; box-shadow: 0 1px 3px rgba(0,0,0,0.2);"></div>
            </div>
          `,
        });

        L.marker([hub.lat, hub.lng], { icon, interactive: false }).addTo(hubGroup);
      });

      // Hiển thị các Cảng Quốc tế & Tàu Xuất Khẩu Toàn Cầu (Nhỏ gọn, sắc nét)
      GLOBAL_EXPORT_HUBS.forEach((port) => {
        const icon = L.divIcon({
          className: 'sago-clean-div-icon',
          iconSize: [0, 0],
          html: `
            <div style="transform: translate(-50%, -100%); display: inline-flex; flex-direction: column; align-items: center;">
              <div style="background: #FFFFFF; border: 1px solid #60A5FA; border-radius: 8px; padding: 2.5px 6px; white-space: nowrap; box-shadow: 0 6px 14px rgba(37,99,235,0.14), 0 2px 0 #93C5FD; text-align: left;">
                <div style="font-size: 8.5px; font-weight: 800; color: #0F172A; display: flex; align-items: center; gap: 4px; line-height: 1.2;">
                  <span>🚢 ${port.name}</span>
                  <span style="background: #EFF6FF; color: #1D4ED8; border: 1px solid #BFDBFE; border-radius: 4px; padding: 0 3.5px; font-size: 7.5px;">${port.country}</span>
                </div>
                <div style="font-size: 7.5px; font-weight: 600; color: #0284C7; margin-top: 0.5px; line-height: 1.15;">${port.vessel}</div>
              </div>
              <div style="width: 6px; height: 6px; border-radius: 999px; background: #2563EB; border: 1.5px solid #FFFFFF; margin-top: 1.5px;"></div>
            </div>
          `,
        });

        L.marker([port.lat, port.lng], { icon }).addTo(hubGroup);
      });
    }

    renderRoutesAndHubs();
  }, [mapReady, showTrafficCorridors, showRadarSweep, currentZoom]);

  // 4. Vẽ các Mô Hình Xe Tải 3D Nổi Khối Nền Trắng (Nhỏ gọn, dễ nhìn, Click để Chọn Xe)
  useEffect(() => {
    if (!mapReady || !mapInstanceRef.current) return;

    async function renderVehicles() {
      const L = await import('leaflet');
      const vehicleGroup = vehicleLayerRef.current;
      if (!vehicleGroup) return;

      vehicleGroup.clearLayers();

      vehicles.forEach((veh) => {
        const gps = VEHICLE_GPS[veh.id] || {
          lat: typeof veh.lat === 'number' ? veh.lat : 10.905,
          lng: typeof veh.lng === 'number' ? veh.lng : 106.768,
        };
        const isSelected = veh.id === activeSelectedId;
        const isDelayed =
          veh.status === 'DELAYED' ||
          veh.status === 'DELAY_RISK' ||
          Boolean(veh.alert);
        const isLoading = veh.status === 'LOADING';
        const speedVal = veh.speedKmh ?? veh.speed ?? 0;

        const borderHex = isDelayed ? '#F43F5E' : isLoading ? '#F59E0B' : '#10B981';
        const pillBg = isDelayed ? '#FFF1F2' : isLoading ? '#FFFBEB' : '#ECFDF5';
        const pillText = isDelayed ? '#BE123C' : isLoading ? '#B45309' : '#047857';
        const shadow3D = isSelected
          ? '0 8px 18px -3px rgba(37, 99, 235, 0.32), 0 2px 0 #2563EB, 0 0 0 2px rgba(59, 130, 246, 0.3)'
          : `0 6px 14px -3px rgba(15, 23, 42, 0.14), 0 2px 0 ${borderHex}`;

        const icon = L.divIcon({
          className: 'sago-clean-div-icon',
          iconSize: [0, 0],
          html: `
            <div style="transform: translate(-50%, -100%) scale(${isSelected ? 1.06 : 1}); display: inline-flex; flex-direction: column; align-items: center; cursor: pointer; transition: transform 0.2s ease;">
              <div style="background: #FFFFFF; border: 1.5px solid ${isSelected ? '#2563EB' : borderHex}; border-radius: 9px; padding: 2.5px 6px; white-space: nowrap; box-shadow: ${shadow3D}; display: flex; align-items: center; gap: 4.5px;">
                <span style="width: 16px; height: 16px; border-radius: 5px; background: ${borderHex}; color: #FFFFFF; display: inline-flex; align-items: center; justify-content: center; font-size: 9px;">🚚</span>
                <div style="text-align: left; line-height: 1.1;">
                  <div style="font-size: 9px; font-weight: 800; color: #0F172A;">${veh.plate}</div>
                  <div style="font-size: 7.5px; font-weight: 600; color: #64748B;">${veh.driver}</div>
                </div>
                <span style="background: ${pillBg}; color: ${pillText}; border: 1px solid ${borderHex}; border-radius: 5px; padding: 1px 4px; font-size: 8px; font-weight: 800;">${speedVal} km/h</span>
              </div>
              <div style="width: 6px; height: 6px; background: #FFFFFF; border-right: 1.5px solid ${isSelected ? '#2563EB' : borderHex}; border-bottom: 1.5px solid ${isSelected ? '#2563EB' : borderHex}; transform: rotate(45deg); margin-top: -3px;"></div>
              <div style="width: 7px; height: 7px; border-radius: 999px; background: ${borderHex}; border: 1.5px solid #FFFFFF; margin-top: 1px; box-shadow: 0 1px 4px rgba(0,0,0,0.22);"></div>
              <div style="width: 16px; height: 4px; border-radius: 999px; background: rgba(15,23,42,0.15); filter: blur(1px); margin-top: -1px;"></div>
            </div>
          `,
        });

        const marker = L.marker([gps.lat, gps.lng], {
          icon,
          zIndexOffset: isSelected ? 1000 : 100,
        });
        marker.on('click', () => {
          handleSelect(veh.id);
        });
        marker.addTo(vehicleGroup);
      });
    }

    renderVehicles();
  }, [mapReady, vehicles, activeSelectedId, handleSelect]);

  // Các hàm điều khiển Camera Toàn Cầu / Việt Nam / Cụm Nhà Máy
  const handleFlyToScope = (scope: 'SOUTH' | 'VIETNAM' | 'WORLD') => {
    const map = mapInstanceRef.current;
    if (!map) return;
    setScaleScope(scope);
    if (scope === 'WORLD') {
      map.flyTo([22.0, 105.0], 2, { duration: 1.2 });
    } else if (scope === 'VIETNAM') {
      map.flyTo([16.0, 106.5], 6, { duration: 1.0 });
    } else {
      map.flyTo([10.905, 106.755], 11, { duration: 1.0 });
    }
  };

  const handleFocusSelected = () => {
    const map = mapInstanceRef.current;
    if (!map || !selectedVehicle) return;
    const gps = VEHICLE_GPS[selectedVehicle.id] || { lat: 10.905, lng: 106.768 };
    map.flyTo([gps.lat, gps.lng], 13, { duration: 0.9 });
  };

  const movingCount = vehicles.filter(
    (v) => v.status === 'MOVING' || v.status === 'ON_TIME'
  ).length;
  const loadingCount = vehicles.filter((v) => v.status === 'LOADING').length;
  const delayedCount = vehicles.filter(
    (v) => v.status === 'DELAYED' || v.status === 'DELAY_RISK' || Boolean(v.alert)
  ).length;

  return (
    <div
      className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-slate-200/90 shadow-[0_12px_36px_-8px_rgba(15,23,42,0.08)] bg-gradient-to-b from-[#F8FAFC] via-[#FFFFFF] to-[#EFF6FF] select-none`}
    >
      {/* Khung Bản đồ Toàn Cầu (Có hỗ trợ hiệu ứng nghiêng 3D nổi khối) */}
      <div
        style={{
          perspective: is3DTilt ? '1400px' : 'none',
        }}
        className="relative w-full h-full overflow-hidden bg-[#F8FAFC]"
      >
        <div
          ref={mapContainerRef}
          style={{
            transform: is3DTilt ? 'rotateX(20deg) scale(1.06)' : 'none',
            transformOrigin: 'center center',
            transition: 'transform 350ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
          className="w-full h-full z-10 bg-[#F8FAFC]"
        />
      </div>

      {/* Top-Left: Bộ Chuyển Đổi Quy Mô Bản Đồ (Cụm Nhà Máy • Toàn Việt Nam • Toàn Thế Giới) */}
      <div className="absolute top-2.5 left-2.5 z-[500] flex flex-wrap items-center gap-1 bg-white/95 backdrop-blur-md p-1 rounded-lg border border-slate-200/90 shadow-[0_4px_14px_rgba(15,23,42,0.08)]">
        <button
          type="button"
          onClick={() => handleFlyToScope('SOUTH')}
          className={`px-2 py-0.5 rounded-md text-[9.5px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
            scaleScope === 'SOUTH'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
          title="Xem chi tiết Cụm Nhà máy & Đội xe Phía Nam"
        >
          <MapPin size={10} />
          <span>Cụm Nhà Máy</span>
        </button>
        <button
          type="button"
          onClick={() => handleFlyToScope('VIETNAM')}
          className={`px-2 py-0.5 rounded-md text-[9.5px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
            scaleScope === 'VIETNAM'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
          title="Xem quy mô Toàn Quốc (Bắc - Trung - Nam)"
        >
          <span>🇻🇳 Toàn Việt Nam</span>
        </button>
        <button
          type="button"
          onClick={() => handleFlyToScope('WORLD')}
          className={`px-2 py-0.5 rounded-md text-[9.5px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
            scaleScope === 'WORLD'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
          title="Thu nhỏ ra quy mô Toàn Thế Giới (Xem các cảng & tàu xuất khẩu 5 châu lục)"
        >
          <Globe2 size={10} />
          <span>🌍 Cả Thế Giới</span>
        </button>
      </div>

      {/* Top-Right: Thanh Chuyển Đổi Chế Độ Nền Trắng 3D / Giao Thông / Vệ Tinh */}
      <div className="absolute top-2.5 right-2.5 z-[500] flex items-center gap-1 bg-white/95 backdrop-blur-md p-1 rounded-lg border border-slate-200/90 shadow-[0_4px_14px_rgba(15,23,42,0.08)]">
        <button
          type="button"
          onClick={() => setMapMode('light')}
          className={`px-2 py-0.5 rounded-md text-[9.5px] font-bold transition-all cursor-pointer ${
            mapMode === 'light'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          ✨ Nền Trắng 3D
        </button>
        <button
          type="button"
          onClick={() => setMapMode('street')}
          className={`px-2 py-0.5 rounded-md text-[9.5px] font-bold transition-all cursor-pointer ${
            mapMode === 'street'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          🗺️ Giao thông
        </button>
        <button
          type="button"
          onClick={() => setMapMode('satellite')}
          className={`px-2 py-0.5 rounded-md text-[9.5px] font-bold transition-all cursor-pointer ${
            mapMode === 'satellite'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          🛰️ Vệ tinh
        </button>
        <button
          type="button"
          onClick={() => setIs3DTilt((v) => !v)}
          title="Bật/tắt góc nghiêng 3D nổi khối"
          className={`px-1.5 py-0.5 rounded-md text-[9.5px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
            is3DTilt
              ? 'bg-sky-50 text-sky-700 border border-sky-200'
              : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Box size={11} />
          <span>3D</span>
        </button>
        <button
          type="button"
          onClick={() => setShowRadarSweep((v) => !v)}
          title="Bật/tắt vòng bán kính trung tâm"
          className={`p-1 rounded-md text-[9.5px] font-bold transition-all cursor-pointer ${
            showRadarSweep
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              : 'text-slate-400 hover:text-slate-700'
          }`}
        >
          <Radar size={11} />
        </button>
        <button
          type="button"
          onClick={() => setShowTrafficCorridors((v) => !v)}
          title="Bật/tắt tuyến đường bộ & hàng hải quốc tế"
          className={`p-1 rounded-md text-[9.5px] font-bold transition-all cursor-pointer ${
            showTrafficCorridors
              ? 'bg-blue-50 text-blue-700 border border-blue-200'
              : 'text-slate-400 hover:text-slate-700'
          }`}
        >
          <Layers size={11} />
        </button>
      </div>

      {/* Bottom-Right: Cụm Nút Phóng To / Thu Nhỏ Toàn Cầu (Z=2 tới Z=18) */}
      <div className="absolute bottom-2.5 right-2.5 z-[500] flex flex-col gap-0.5 bg-white/95 backdrop-blur-md p-1 rounded-lg border border-slate-200/90 shadow-[0_4px_14px_rgba(15,23,42,0.08)]">
        <button
          type="button"
          onClick={() => mapInstanceRef.current?.zoomIn()}
          title="Phóng to bản đồ"
          className="p-1 rounded-md text-slate-700 hover:text-blue-600 hover:bg-blue-50 transition cursor-pointer"
        >
          <Plus size={13} />
        </button>
        <button
          type="button"
          onClick={() => mapInstanceRef.current?.zoomOut()}
          title="Thu nhỏ bản đồ (ra tới quy mô Cả Thế Giới)"
          className="p-1 rounded-md text-slate-700 hover:text-blue-600 hover:bg-blue-50 transition cursor-pointer"
        >
          <Minus size={13} />
        </button>
        <button
          type="button"
          onClick={handleFocusSelected}
          title="Đưa tâm bản đồ tới xe đang chọn"
          className="p-1 rounded-md text-blue-600 hover:bg-blue-50 transition cursor-pointer"
        >
          <Crosshair size={13} />
        </button>
        <button
          type="button"
          onClick={() => handleFlyToScope('WORLD')}
          title="Xem toàn cảnh Cả Thế Giới"
          className="p-1 rounded-md text-slate-700 hover:text-blue-600 hover:bg-blue-50 transition cursor-pointer"
        >
          <Maximize2 size={13} />
        </button>
      </div>

      {/* Bottom-Left: Chú Thích Trạng Thái Đội Xe & Tàu Xuất Khẩu Quốc Tế */}
      <div className="absolute bottom-2.5 left-2.5 z-[500] flex flex-wrap items-center gap-1.5 pointer-events-none">
        <div className="flex items-center gap-2.5 px-2.5 py-1 rounded-lg bg-white/95 backdrop-blur-md border border-slate-200/90 text-slate-800 text-[9.5px] font-bold shadow-[0_4px_14px_rgba(15,23,42,0.08)]">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" /> Xe đang chạy ({movingCount})
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-amber-500 inline-block" /> Đang bốc hàng ({loadingCount})
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-rose-500 inline-block" /> Nguy cơ trễ ({delayedCount})
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-blue-600 inline-block" /> Cảng &amp; Tàu Quốc tế (7)
          </span>
        </div>

        {!compact && (
          <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/95 backdrop-blur-md border border-slate-200/90 text-slate-700 text-[9.5px] font-semibold shadow-[0_4px_14px_rgba(15,23,42,0.08)]">
            <Compass size={11} className="text-blue-600" />
            <span>
              Mức thu phóng: Z={currentZoom} ({scaleScope === 'WORLD' ? 'Toàn Cầu' : scaleScope === 'VIETNAM' ? 'Việt Nam' : 'Cụm Nhà Máy'})
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
