'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import type {
  Map as LeafletMap,
  LayerGroup as LeafletLayerGroup,
  TileLayer as LeafletTileLayer,
} from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Truck,
  Building2,
  Radio,
  Layers,
  Sun,
  Moon,
  Satellite,
  Play,
  Sparkles,
  Navigation,
} from 'lucide-react';

export interface MapClusterData {
  id: string;
  name: string;
  province: string;
  region: 'NORTH' | 'CENTRAL' | 'SOUTH';
  lat: number;
  lng: number;
  ordersCount: number;
  tonnage: number;
  trucksActive: number;
  revenueMln: number;
  otifRate: number;
  topClient: string;
  status: 'HIGH_DENSITY' | 'OPTIMAL' | 'MODERATE';
}

export interface LiveVehicle {
  plate: string;
  driver: string;
  phone: string;
  lat: number;
  lng: number;
  speed: number; // km/h
  cargo: string;
  tonnage: number;
  route: string;
  originName: string;
  originCoords: [number, number];
  destination: string;
  destCoords: [number, number];
  waypoints: [number, number][];
  eta: string;
  status: 'IN_TRANSIT' | 'LOADING' | 'COMPLETED';
}

const DEFAULT_CLUSTERS: MapClusterData[] = [
  {
    id: 'HN',
    name: 'KCN Bắc Thăng Long & Đông Anh',
    province: 'Hà Nội',
    region: 'NORTH',
    lat: 21.08,
    lng: 105.80,
    ordersCount: 8,
    tonnage: 68.5,
    trucksActive: 3,
    revenueMln: 342,
    otifRate: 98.2,
    topClient: 'Vinasteel Thăng Long',
    status: 'HIGH_DENSITY',
  },
  {
    id: 'HY',
    name: 'KCN Phố Nối A & Như Quỳnh',
    province: 'Hưng Yên',
    region: 'NORTH',
    lat: 20.88,
    lng: 106.02,
    ordersCount: 6,
    tonnage: 52.4,
    trucksActive: 2,
    revenueMln: 285,
    otifRate: 96.5,
    topClient: 'Hòa Phát Window',
    status: 'HIGH_DENSITY',
  },
  {
    id: 'HP',
    name: 'Cụm Đình Vũ & Cảng Lạch Huyện',
    province: 'Hải Phòng',
    region: 'NORTH',
    lat: 20.85,
    lng: 106.68,
    ordersCount: 4,
    tonnage: 36.8,
    trucksActive: 2,
    revenueMln: 198,
    otifRate: 97.0,
    topClient: 'Cơ khí Duyên Hải',
    status: 'OPTIMAL',
  },
  {
    id: 'BN',
    name: 'KCN Yên Phong & Tiên Sơn',
    province: 'Bắc Ninh',
    region: 'NORTH',
    lat: 21.22,
    lng: 106.08,
    ordersCount: 5,
    tonnage: 41.2,
    trucksActive: 2,
    revenueMln: 215,
    otifRate: 99.1,
    topClient: 'Tập đoàn An Phát',
    status: 'OPTIMAL',
  },
  {
    id: 'PT',
    name: 'Khu Công Nghiệp Thụy Vân',
    province: 'Phú Thọ',
    region: 'NORTH',
    lat: 21.32,
    lng: 105.28,
    ordersCount: 2,
    tonnage: 18.0,
    trucksActive: 1,
    revenueMln: 95,
    otifRate: 95.0,
    topClient: 'Cơ khí Vĩnh Tường',
    status: 'MODERATE',
  },
  {
    id: 'DN',
    name: 'KCN Hòa Khánh & Liên Chiểu',
    province: 'Đà Nẵng',
    region: 'CENTRAL',
    lat: 16.06,
    lng: 108.22,
    ordersCount: 3,
    tonnage: 26.5,
    trucksActive: 1,
    revenueMln: 142,
    otifRate: 96.0,
    topClient: 'Miền Trung Steel EPC',
    status: 'OPTIMAL',
  },
  {
    id: 'BD',
    name: 'KCN VSIP 1-2 & Sóng Thần',
    province: 'Bình Dương',
    region: 'SOUTH',
    lat: 11.08,
    lng: 106.65,
    ordersCount: 7,
    tonnage: 58.0,
    trucksActive: 3,
    revenueMln: 310,
    otifRate: 97.8,
    topClient: 'Thép Vạn Lợi Nam Bộ',
    status: 'HIGH_DENSITY',
  },
  {
    id: 'HCM',
    name: 'Cụm Cát Lái & KCN Hiệp Phước',
    province: 'TP. Hồ Chí Minh',
    region: 'SOUTH',
    lat: 10.75,
    lng: 106.68,
    ordersCount: 9,
    tonnage: 74.2,
    trucksActive: 4,
    revenueMln: 410,
    otifRate: 98.5,
    topClient: 'Kim Khí Sài Gòn',
    status: 'HIGH_DENSITY',
  },
  {
    id: 'DNI',
    name: 'KCN Biên Hòa 2 & Amata',
    province: 'Đồng Nai',
    region: 'SOUTH',
    lat: 10.95,
    lng: 106.92,
    ordersCount: 4,
    tonnage: 34.0,
    trucksActive: 2,
    revenueMln: 182,
    otifRate: 95.8,
    topClient: 'Kizuna DongNai Fab',
    status: 'OPTIMAL',
  },
  {
    id: 'CT',
    name: 'KCN Trà Nóc & Cảng Cần Thơ',
    province: 'Cần Thơ',
    region: 'SOUTH',
    lat: 10.04,
    lng: 105.78,
    ordersCount: 2,
    tonnage: 16.5,
    trucksActive: 1,
    revenueMln: 88,
    otifRate: 94.2,
    topClient: 'Cơ khí Miền Tây',
    status: 'MODERATE',
  },
];

const WAREHOUSE_HUBS = [
  { name: 'Kho Tổng SAGO Phố Nối A', lat: 20.98, lng: 106.18, code: 'WH-MAIN', capacity: '12.000 tấn', available: '3.450 tấn' },
  { name: 'Trung Chuyển ICD Gia Lâm', lat: 21.04, lng: 105.92, code: 'HUB-HN', capacity: '5.000 tấn', available: '1.200 tấn' },
  { name: 'Kho Tổng Miền Nam Sóng Thần', lat: 10.90, lng: 106.77, code: 'WH-SOUTH', capacity: '15.000 tấn', available: '4.800 tấn' },
  { name: 'Kho Cảng Cát Lái Logistics', lat: 10.76, lng: 106.82, code: 'HUB-CATLAI', capacity: '8.000 tấn', available: '2.100 tấn' },
  { name: 'Kho Trung Bộ Hòa Khánh', lat: 16.14, lng: 108.12, code: 'WH-CENTRAL', capacity: '6.000 tấn', available: '1.850 tấn' },
];

export const DEFAULT_LIVE_VEHICLES: LiveVehicle[] = [
  {
    plate: '29C-123.45',
    driver: 'Nguyễn Văn Tài',
    phone: '0912.345.678',
    lat: 20.89,
    lng: 106.38,
    speed: 64,
    cargo: '16 Tấm thép SS400 (Dày 10mm)',
    tonnage: 18.5,
    route: 'Hưng Yên ➔ Hải Phòng (QL5)',
    originName: 'Kho SAGO Phố Nối A',
    originCoords: [20.98, 106.05],
    destination: 'Cơ khí Duyên Hải Đình Vũ',
    destCoords: [20.85, 106.77],
    waypoints: [
      [20.98, 106.05],
      [20.94, 106.18],
      [20.93, 106.32],
      [20.89, 106.38],
      [20.87, 106.52],
      [20.85, 106.68],
      [20.85, 106.77],
    ],
    eta: '45 phút nữa',
    status: 'IN_TRANSIT',
  },
  {
    plate: '15C-882.19',
    driver: 'Trần Đình Trọng',
    phone: '0988.765.432',
    lat: 21.14,
    lng: 105.95,
    speed: 52,
    cargo: '120 Cây nhôm Xingfa 55',
    tonnage: 8.2,
    route: 'Bắc Ninh ➔ Hà Nội',
    originName: 'KCN Yên Phong (Bắc Ninh)',
    originCoords: [21.22, 106.08],
    destination: 'KCN Bắc Thăng Long',
    destCoords: [21.12, 105.78],
    waypoints: [
      [21.22, 106.08],
      [21.19, 106.01],
      [21.14, 105.95],
      [21.09, 105.88],
      [21.11, 105.83],
      [21.12, 105.78],
    ],
    eta: '25 phút nữa',
    status: 'IN_TRANSIT',
  },
  {
    plate: '51D-902.31',
    driver: 'Lê Hoàng Nam',
    phone: '0903.112.233',
    lat: 10.84,
    lng: 106.75,
    speed: 48,
    cargo: 'Container 40ft thép kết cấu',
    tonnage: 28.0,
    route: 'Sóng Thần ➔ Cảng Cát Lái',
    originName: 'Kho Tổng Sóng Thần',
    originCoords: [10.90, 106.77],
    destination: 'ICD Cát Lái Tân Cảng',
    destCoords: [10.76, 106.82],
    waypoints: [
      [10.90, 106.77],
      [10.87, 106.76],
      [10.84, 106.75],
      [10.80, 106.76],
      [10.78, 106.79],
      [10.76, 106.82],
    ],
    eta: '30 phút nữa',
    status: 'IN_TRANSIT',
  },
  {
    plate: '43C-654.20',
    driver: 'Phạm Quốc Bảo',
    phone: '0977.889.900',
    lat: 15.55,
    lng: 108.55,
    speed: 68,
    cargo: '200 Bộ bu lông neo + Cột Zamil',
    tonnage: 12.0,
    route: 'Đà Nẵng ➔ Chu Lai Quảng Nam',
    originName: 'KCN Hòa Khánh (Đà Nẵng)',
    originCoords: [16.07, 108.15],
    destination: 'Thaco Chu Lai Fab',
    destCoords: [15.42, 108.68],
    waypoints: [
      [16.07, 108.15],
      [15.98, 108.24],
      [15.86, 108.33],
      [15.70, 108.45],
      [15.55, 108.55],
      [15.48, 108.62],
      [15.42, 108.68],
    ],
    eta: '50 phút nữa',
    status: 'IN_TRANSIT',
  },
  {
    plate: '65C-331.88',
    driver: 'Huỳnh Văn Mười',
    phone: '0939.554.433',
    lat: 10.35,
    lng: 106.15,
    speed: 72,
    cargo: '80 Thùng sơn tĩnh điện Jotun',
    tonnage: 6.5,
    route: 'TP.HCM ➔ Cần Thơ (Cao tốc)',
    originName: 'Kho Cát Lái Logistics',
    originCoords: [10.76, 106.82],
    destination: 'KCN Trà Nóc',
    destCoords: [10.04, 105.78],
    waypoints: [
      [10.76, 106.82],
      [10.73, 106.63],
      [10.53, 106.36],
      [10.38, 106.28],
      [10.35, 106.15],
      [10.27, 105.95],
      [10.15, 105.82],
      [10.04, 105.78],
    ],
    eta: '1 giờ 15 phút',
    status: 'IN_TRANSIT',
  },
];

export const LIVE_VEHICLES = DEFAULT_LIVE_VEHICLES;

const TILE_LAYERS = {
  DARK: {
    base: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png',
    reference: null,
    subdomains: 'abcd',
    className: 'dark-tiles',
    maxZoom: 19,
  },
  LIGHT: {
    base: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png',
    reference: null,
    subdomains: 'abcd',
    className: 'light-tiles',
    maxZoom: 19,
  },
  SATELLITE: {
    base: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    reference: 'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
    subdomains: '',
    className: 'satellite-tiles',
    refClassName: 'satellite-ref-tiles',
    maxZoom: 18,
  },
};

const REGIONAL_MACRO_HUBS = [
  {
    id: 'MACRO_NORTH',
    region: 'NORTH' as const,
    name: 'Vùng Kinh Tế Trọng Điểm Bắc Bộ',
    province: 'Cụm Bắc Bộ',
    detailList: 'Hà Nội · Hải Phòng · Bắc Ninh · Hưng Yên · Phú Thọ',
    lat: 21.05,
    lng: 105.95,
    targetZoom: 8.5,
    ordersCount: 25,
    tonnage: 216.9,
    trucksActive: 10,
    revenueMln: 1135,
    otifRate: 97.4,
    status: 'HIGH_DENSITY' as const,
  },
  {
    id: 'MACRO_CENTRAL',
    region: 'CENTRAL' as const,
    name: 'Vùng Kinh Tế Duyên Hải Miền Trung',
    province: 'Cụm Miền Trung',
    detailList: 'Đà Nẵng · Chu Lai · Dung Quất',
    lat: 16.06,
    lng: 108.22,
    targetZoom: 9.0,
    ordersCount: 3,
    tonnage: 26.5,
    trucksActive: 1,
    revenueMln: 142,
    otifRate: 96.0,
    status: 'OPTIMAL' as const,
  },
  {
    id: 'MACRO_SOUTH',
    region: 'SOUTH' as const,
    name: 'Vùng Kinh Tế Đông Nam Bộ',
    province: 'Cụm Đông Nam Bộ',
    detailList: 'TP.HCM · Bình Dương · Đồng Nai',
    lat: 10.88,
    lng: 106.75,
    targetZoom: 8.8,
    ordersCount: 20,
    tonnage: 166.2,
    trucksActive: 9,
    revenueMln: 902,
    otifRate: 97.3,
    status: 'HIGH_DENSITY' as const,
  },
  {
    id: 'MACRO_MEKONG',
    region: 'MEKONG' as const,
    name: 'Vùng Đồng Bằng Sông Cửu Long',
    province: 'Cụm Tây Nam Bộ',
    detailList: 'Cần Thơ · Hậu Giang · Tiền Giang',
    lat: 10.04,
    lng: 105.78,
    targetZoom: 9.0,
    ordersCount: 2,
    tonnage: 16.5,
    trucksActive: 1,
    revenueMln: 88,
    otifRate: 94.2,
    status: 'OPTIMAL' as const,
  },
];

export interface HoloLandmark {
  id: string;
  name: string;
  subname: string;
  category: 'MOUNTAIN' | 'PORT' | 'WAREHOUSE' | 'METRO' | 'NATURE';
  badge: string;
  x: number;
  y: number;
  image: string;
  coords: string;
  location: string;
  throughput: string;
  capacity: string;
  trucks: number;
  otif: number;
  status: string;
  speed: string;
  desc: string;
  targetRegion: 'NORTH' | 'CENTRAL' | 'SOUTH' | 'MEKONG';
  lat: number;
  lng: number;
  clusterId?: string;
}

export const DIGITAL_TWIN_LANDMARKS: HoloLandmark[] = [
  {
    id: 'hai-van',
    name: 'Đèo Hải Vân & Hành Lang Miền Trung',
    subname: '油麻山 / ĐỈNH NÚI & HẦM XUYÊN BẠCH MÃ',
    category: 'MOUNTAIN',
    badge: 'ĐIỂM NÓNG DUYÊN HẢI',
    x: 550,
    y: 280,
    image: '/images/gis_mountain_hub.jpg',
    coords: '16.195° N, 108.125° E',
    location: 'Thừa Thiên Huế - Đà Nẵng · Tuyến CT01 & QL1A',
    throughput: '2.450 Tấn/Ngày',
    capacity: 'Hầm đôi 6.28 km · 4 làn xe',
    trucks: 4,
    otif: 98.4,
    status: 'THÔNG SUỐT (62 km/h)',
    speed: '62 km/h',
    desc: 'Đoạn tuyến huyết mạch vượt đèo Hải Vân nối liền hai đầu kinh tế Bắc - Nam. Hệ thống điều phối giao vận SAGO TMS AI liên tục cập nhật vị trí GPS đoàn xe, cảnh báo thời tiết và điều tiết lộ trình tự động.',
    targetRegion: 'CENTRAL',
    lat: 16.06,
    lng: 108.22,
    clusterId: 'DN',
  },
  {
    id: 'lach-huyen',
    name: 'Siêu Cảng Quốc Tế Lạch Huyện & Đình Vũ',
    subname: 'CỬA NGÕ CONTAINER NƯỚC SÂU BẮC BỘ',
    category: 'PORT',
    badge: 'CẢNG QUỐC TẾ',
    x: 440,
    y: 145,
    image: '/images/gis_facility_radar.jpg',
    coords: '20.852° N, 106.879° E',
    location: 'Cát Hải - Đình Vũ, Hải Phòng',
    throughput: '18.500 TEU/Tuần',
    capacity: '100.000 DWT Tàu mẹ',
    trucks: 6,
    otif: 99.1,
    status: 'HOẠT ĐỘNG TỐI ĐA',
    speed: '45 km/h',
    desc: 'Đầu mối tiếp nhận thép cuộn, phôi kim loại và vật tư công trình quốc tế, trực tiếp liên kết cao tốc Hà Nội - Hải Phòng qua cụm 4 cầu cẩu STS bờ biển hiện đại.',
    targetRegion: 'NORTH',
    lat: 20.85,
    lng: 106.68,
    clusterId: 'HP',
  },
  {
    id: 'pho-noi',
    name: 'Kho Tổng SAGO Phố Nối A & ICD Bắc Ninh',
    subname: 'TRUNG TÂM PHÂN PHỐI SẢN LƯỢNG MIỀN BẮC',
    category: 'WAREHOUSE',
    badge: 'KHO TỔNG TRUNG ƯƠNG',
    x: 340,
    y: 135,
    image: '/images/gis_facility_radar.jpg',
    coords: '20.942° N, 106.035° E',
    location: 'Yên Mỹ, Hưng Yên (QL5 & Vành đai 4)',
    throughput: '12.000 Tấn Khả dụng',
    capacity: '18.000 Tấn Mặt sàn',
    trucks: 8,
    otif: 98.2,
    status: 'TỐI ƯU HÓA TỒN KHO',
    speed: '55 km/h',
    desc: 'Trọng tâm trung chuyển cơ khí, kết cấu thép và vật tư phụ trợ phục vụ toàn bộ chuỗi sản xuất công nghiệp vùng Thủ đô và tam giác kinh tế phía Bắc.',
    targetRegion: 'NORTH',
    lat: 20.88,
    lng: 106.02,
    clusterId: 'HY',
  },
  {
    id: 'cat-lai',
    name: 'Siêu Cảng Cát Lái & KCN Sóng Thần',
    subname: 'ĐẦU TÀU LOGISTICS VÙNG ĐÔNG NAM BỘ',
    category: 'PORT',
    badge: 'TRỌNG ĐIỂM QUỐC GIA',
    x: 620,
    y: 440,
    image: '/images/gis_facility_radar.jpg',
    coords: '10.762° N, 106.798° E',
    location: 'TP. Thủ Đức - Dĩ An (Đồng Nai / Bình Dương)',
    throughput: '14.200 Tấn/Tuần',
    capacity: '15.000 Tấn Kho bãi',
    trucks: 9,
    otif: 98.5,
    status: 'THÔNG QUAN 24/7',
    speed: '50 km/h',
    desc: 'Cụm logistics công suất lớn nhất cả nước kết nối mạng lưới cao tốc Long Thành - Dầu Giây và đường vành đai 3, trung chuyển hàng hóa công nghiệp 24/7.',
    targetRegion: 'SOUTH',
    lat: 10.75,
    lng: 106.68,
    clusterId: 'HCM',
  },
  {
    id: 'can-tho',
    name: 'Trung Tâm Logistics Cần Thơ & Cảng Trà Nóc',
    subname: 'HẬU CẦN VẬN TẢI TÂY NAM BỘ',
    category: 'WAREHOUSE',
    badge: 'CỬA NGÕ MIỀN TÂY',
    x: 480,
    y: 520,
    image: '/images/gis_mountain_hub.jpg',
    coords: '10.043° N, 105.782° E',
    location: 'Quận Bình Thủy, Cần Thơ (Sông Hậu)',
    throughput: '3.800 Tấn/Tuần',
    capacity: '8.000 Tấn Kho bãi',
    trucks: 2,
    otif: 94.2,
    status: 'VẬN HÀNH ỔN ĐỊNH',
    speed: '65 km/h',
    desc: 'Hạt nhân logistics kết nối mạng lưới đường thủy sông Mekong và cao tốc Trung Lương - Mỹ Thuận - Cần Thơ, bảo đảm cung ứng cho 13 tỉnh ĐBSCL.',
    targetRegion: 'MEKONG',
    lat: 10.04,
    lng: 105.78,
    clusterId: 'CT',
  },
];

export const ISOMETRIC_FLEET_TRUCKS = [
  { plate: '29C-123.45', driver: 'Nguyễn Văn Tài', x: 395, y: 140, speed: 64, cargo: '18.5T Thép tấm' },
  { plate: '15C-882.19', driver: 'Trần Đình Trọng', x: 360, y: 125, speed: 52, cargo: '8.2T Nhôm Xingfa' },
  { plate: '43C-654.20', driver: 'Phạm Quốc Bảo', x: 575, y: 310, speed: 68, cargo: '12.0T Bu lông neo' },
  { plate: '51D-902.31', driver: 'Lê Hoàng Nam', x: 640, y: 425, speed: 48, cargo: '28.0T Thép kết cấu' },
  { plate: '65C-331.88', driver: 'Huỳnh Văn Mười', x: 525, y: 490, speed: 72, cargo: '6.5T Sơn tĩnh điện' },
];

export interface ControlTowerMapProps {
  onSelectCluster?: (cluster: MapClusterData) => void;
  selectedClusterId?: string;
  selectedVehiclePlate?: string | null;
  onSelectVehicle?: (vehicle: LiveVehicle | null) => void;
  perspective?: '3D' | '2D';
  onPerspectiveChange?: (perspective: '3D' | '2D') => void;
}

export default function ControlTowerMap({
  onSelectCluster,
  selectedClusterId,
  selectedVehiclePlate,
  onSelectVehicle,
  perspective: externalPerspective,
  onPerspectiveChange,
}: ControlTowerMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<LeafletMap | null>(null);
  const leafletRef = useRef<typeof import('leaflet') | null>(null);
  const tileLayerBaseRef = useRef<LeafletTileLayer | null>(null);
  const tileLayerRefRef = useRef<LeafletTileLayer | null>(null);
  const currentTileStyleRef = useRef<string | null>(null);

  const routeGroupRef = useRef<LeafletLayerGroup | null>(null);
  const macroGroupRef = useRef<LeafletLayerGroup | null>(null);
  const detailGroupRef = useRef<LeafletLayerGroup | null>(null);
  const hubGroupRef = useRef<LeafletLayerGroup | null>(null);
  const fleetGroupRef = useRef<LeafletLayerGroup | null>(null);

  const lastFlewVehicleRef = useRef<string | null>(null);
  const onSelectClusterRef = useRef(onSelectCluster);
  const onSelectVehicleRef = useRef(onSelectVehicle);

  const [mapReady, setMapReady] = useState(false);
  const [internalSelectedPlate, setInternalSelectedPlate] = useState<string | null>(null);
  const activeVehiclePlate = selectedVehiclePlate !== undefined ? selectedVehiclePlate : internalSelectedPlate;

  // Perspective Mode (3D Digital Twin vs 2D Tactical GIS)
  const [internalPerspective, setInternalPerspective] = useState<'3D' | '2D'>('2D');
  const perspective = externalPerspective !== undefined ? externalPerspective : internalPerspective;

  // Active Holographic Detail Card in 3D Mode (Default to Hai Van to match reference photo "油麻山")
  const [activeHoloCard, setActiveHoloCard] = useState<HoloLandmark | null>(DIGITAL_TWIN_LANDMARKS[0]);

  const setPerspectiveMode = useCallback((mode: '3D' | '2D') => {
    if (externalPerspective === undefined) {
      setInternalPerspective(mode);
    }
    onPerspectiveChange?.(mode);
    if (mode === '2D') {
      setTimeout(() => {
        if (mapInstanceRef.current) {
          mapInstanceRef.current.invalidateSize();
        }
      }, 100);
    }
  }, [externalPerspective, onPerspectiveChange]);

  // Layer switches & View Mode
  type ViewFilter = 'ALL' | 'FLEET' | 'HUBS' | 'DENSITY';
  const [viewFilter, setViewFilter] = useState<ViewFilter>('ALL');
  const [mapStyle, setMapStyle] = useState<'DARK' | 'LIGHT' | 'SATELLITE'>('LIGHT');
  const [activeRegion, setActiveRegion] = useState<'WORLD' | 'ALL' | 'NORTH' | 'CENTRAL' | 'SOUTH' | 'MEKONG'>('ALL');
  const [isFullscreen, setIsFullscreen] = useState(false);

  const isLight = mapStyle === 'LIGHT';
  const isSatellite = mapStyle === 'SATELLITE';

  const selectedVehicleObj = DEFAULT_LIVE_VEHICLES.find((v) => v.plate === activeVehiclePlate) || null;

  const showFleet = viewFilter === 'ALL' || viewFilter === 'FLEET';
  const showHubs = (viewFilter === 'ALL' || viewFilter === 'HUBS') && !selectedVehicleObj;
  const showDensity = (viewFilter === 'ALL' || viewFilter === 'DENSITY') && !selectedVehicleObj;

  const activeRegionRef = useRef(activeRegion);
  const showDensityRef = useRef(showDensity);
  const showHubsRef = useRef(showHubs);
  const mapStyleRef = useRef(mapStyle);

  const handleSelectVehicle = useCallback((veh: LiveVehicle | null) => {
    if (selectedVehiclePlate === undefined) {
      setInternalSelectedPlate(veh ? veh.plate : null);
    }
    if (onSelectVehicleRef.current) {
      onSelectVehicleRef.current(veh);
    }
  }, [selectedVehiclePlate]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.invalidateSize();
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [isFullscreen]);

  // Synchronize macro vs detail density clusters and warehouse hubs based on Leaflet zoom
  const syncZoomLayers = () => {
    const map = mapInstanceRef.current;
    if (!map || !macroGroupRef.current || !detailGroupRef.current || !hubGroupRef.current) return;
    const currentZoom = map.getZoom();
    const isMacro = currentZoom < 7.2 && activeRegionRef.current === 'ALL';

    if (showDensityRef.current) {
      if (isMacro) {
        if (!map.hasLayer(macroGroupRef.current)) macroGroupRef.current.addTo(map);
        if (map.hasLayer(detailGroupRef.current)) map.removeLayer(detailGroupRef.current);
      } else {
        if (map.hasLayer(macroGroupRef.current)) map.removeLayer(macroGroupRef.current);
        if (!map.hasLayer(detailGroupRef.current)) detailGroupRef.current.addTo(map);
      }
    } else {
      if (map.hasLayer(macroGroupRef.current)) map.removeLayer(macroGroupRef.current);
      if (map.hasLayer(detailGroupRef.current)) map.removeLayer(detailGroupRef.current);
    }

    if (showHubsRef.current && !isMacro) {
      if (!map.hasLayer(hubGroupRef.current)) hubGroupRef.current.addTo(map);
    } else {
      if (map.hasLayer(hubGroupRef.current)) map.removeLayer(hubGroupRef.current);
    }
  };

  const syncZoomLayersRef = useRef(syncZoomLayers);

  useEffect(() => {
    onSelectClusterRef.current = onSelectCluster;
    onSelectVehicleRef.current = onSelectVehicle;
    activeRegionRef.current = activeRegion;
    showDensityRef.current = showDensity;
    showHubsRef.current = showHubs;
    mapStyleRef.current = mapStyle;
    syncZoomLayersRef.current = syncZoomLayers;
  });

  // 1. Initialize Map ONCE on mount (clean up only on unmount)
  useEffect(() => {
    let isCancelled = false;

    async function initLeaflet() {
      if (typeof window === 'undefined' || !mapContainerRef.current) return;

      const L = await import('leaflet');
      leafletRef.current = L;

      if (isCancelled) return;

      if (!mapInstanceRef.current && mapContainerRef.current) {
        const map = L.map(mapContainerRef.current, {
          center: [15.8, 107.5],
          zoom: 6,
          minZoom: 2,
          maxZoom: 19,
          zoomControl: false,
          attributionControl: false,
          worldCopyJump: true,
        });

        mapInstanceRef.current = map;

        // Layer groups
        routeGroupRef.current = L.layerGroup().addTo(map);
        macroGroupRef.current = L.layerGroup();
        detailGroupRef.current = L.layerGroup();
        hubGroupRef.current = L.layerGroup();
        fleetGroupRef.current = L.layerGroup().addTo(map);

        map.on('zoom', () => syncZoomLayersRef.current?.());
        map.on('zoomend', () => syncZoomLayersRef.current?.());

        setTimeout(() => {
          if (mapInstanceRef.current) {
            mapInstanceRef.current.invalidateSize();
          }
        }, 100);
        setTimeout(() => {
          if (mapInstanceRef.current) {
            mapInstanceRef.current.invalidateSize();
          }
        }, 350);

        setMapReady(true);
      }
    }

    initLeaflet();

    const resizeObserver = new ResizeObserver(() => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.invalidateSize();
      }
    });

    if (mapContainerRef.current) {
      resizeObserver.observe(mapContainerRef.current);
    }

    return () => {
      isCancelled = true;
      resizeObserver.disconnect();
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        tileLayerBaseRef.current = null;
        tileLayerRefRef.current = null;
        currentTileStyleRef.current = null;
        setMapReady(false);
      }
    };
  }, []);

  // 1.1 Dedicated Basemap Tile Layer Switcher (Handles Dark, Light, Satellite with zero redraw glitches)
  useEffect(() => {
    if (!mapReady || !mapInstanceRef.current || !leafletRef.current) return;
    const L = leafletRef.current;
    const map = mapInstanceRef.current;

    if (currentTileStyleRef.current !== mapStyle) {
      currentTileStyleRef.current = mapStyle;

      if (tileLayerBaseRef.current) {
        map.removeLayer(tileLayerBaseRef.current);
        tileLayerBaseRef.current = null;
      }
      if (tileLayerRefRef.current) {
        map.removeLayer(tileLayerRefRef.current);
        tileLayerRefRef.current = null;
      }

      const tileConfig = TILE_LAYERS[mapStyle];
      const baseLayer = L.tileLayer(tileConfig.base, {
        maxZoom: tileConfig.maxZoom || 19,
        className: tileConfig.className,
        subdomains: tileConfig.subdomains || 'abc',
      });
      baseLayer.addTo(map);
      baseLayer.bringToBack();
      tileLayerBaseRef.current = baseLayer;

      if (tileConfig.reference) {
        const refLayer = L.tileLayer(tileConfig.reference, {
          maxZoom: tileConfig.maxZoom || 18,
          className: tileConfig.refClassName || '',
          opacity: 0.95,
        });
        refLayer.addTo(map);
        tileLayerRefRef.current = refLayer;
      }

      map.invalidateSize();
    }
  }, [mapReady, mapStyle]);

  // 2. Vector Layers & Features Update (Runs when data or visual styles change without recreating map)
  useEffect(() => {
    if (!mapReady || !mapInstanceRef.current || !leafletRef.current) return;
    const L = leafletRef.current;
    const map = mapInstanceRef.current;

    // Clear all vector groups
    routeGroupRef.current?.clearLayers();
    macroGroupRef.current?.clearLayers();
    detailGroupRef.current?.clearLayers();
    hubGroupRef.current?.clearLayers();
    fleetGroupRef.current?.clearLayers();

    // 3. Layer 1: Delivery Arteries OR Specific Route of Selected Vehicle
    if (selectedVehicleObj) {
      // Outer glowing path
      const outerLine = L.polyline(selectedVehicleObj.waypoints, {
        color: isLight ? '#2563EB' : isSatellite ? '#000000' : '#06B6D4',
        weight: isSatellite ? 10 : 8,
        opacity: isLight ? 0.22 : isSatellite ? 0.75 : 0.35,
        lineCap: 'round',
        lineJoin: 'round',
      });
      routeGroupRef.current?.addLayer(outerLine);

      // Calculate completed vs remaining path split
      let currentIdx = selectedVehicleObj.waypoints.findIndex(
        (pt) => Math.abs(pt[0] - selectedVehicleObj.lat) < 0.02 && Math.abs(pt[1] - selectedVehicleObj.lng) < 0.02
      );
      if (currentIdx === -1) currentIdx = Math.floor(selectedVehicleObj.waypoints.length / 2);

      const completedSlice = selectedVehicleObj.waypoints.slice(0, currentIdx + 1);
      const remainingSlice = selectedVehicleObj.waypoints.slice(currentIdx);

      // Completed portion: Solid glowing emerald
      const compLine = L.polyline(completedSlice, {
        color: isLight ? '#059669' : '#10B981',
        weight: isSatellite ? 5.5 : 4.8,
        opacity: 1,
        lineCap: 'round',
      });
      routeGroupRef.current?.addLayer(compLine);

      // Remaining portion: Animated dashed blue/cyan
      const remLine = L.polyline(remainingSlice, {
        color: isLight ? '#2563EB' : isSatellite ? '#00F0FF' : '#38BDF8',
        weight: isSatellite ? 4.5 : 4,
        dashArray: '8, 8',
        opacity: 1,
        lineCap: 'round',
      });
      routeGroupRef.current?.addLayer(remLine);

      // Origin Point Pin
      const originHtml = isLight
        ? `
          <div class="group relative inline-flex items-center justify-center select-none" style="white-space: nowrap !important; transform: translate(-50%, -100%);">
            <div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/95 border-2 border-emerald-600 text-emerald-900 text-[10px] font-bold shadow-xl backdrop-blur-md">
              <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>Xuất phát: ${selectedVehicleObj.originName}</span>
            </div>
            <div class="w-1.5 h-2.5 bg-emerald-600 mx-auto -mt-0.5"></div>
          </div>
        `
        : isSatellite
        ? `
          <div class="group relative inline-flex items-center justify-center select-none" style="white-space: nowrap !important; transform: translate(-50%, -100%);">
            <div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950/95 border-2 border-emerald-400 text-emerald-300 text-[10px] font-bold shadow-[0_0_16px_rgba(16,185,129,0.7)] backdrop-blur-md">
              <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>Xuất phát: ${selectedVehicleObj.originName}</span>
            </div>
            <div class="w-1.5 h-2.5 bg-emerald-400 mx-auto -mt-0.5"></div>
          </div>
        `
        : `
          <div class="group relative inline-flex items-center justify-center select-none" style="white-space: nowrap !important; transform: translate(-50%, -100%);">
            <div class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-950/95 border border-emerald-400 text-emerald-200 text-[10px] font-bold shadow-2xl backdrop-blur-md">
              <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>Xuất phát: ${selectedVehicleObj.originName}</span>
            </div>
            <div class="w-1.5 h-2.5 bg-emerald-400 mx-auto -mt-0.5"></div>
          </div>
        `;

      const originIcon = L.divIcon({
        html: originHtml,
        className: 'custom-hub-marker',
        iconSize: [0, 0],
      });
      routeGroupRef.current?.addLayer(L.marker(selectedVehicleObj.originCoords, { icon: originIcon }));

      // Destination Point Pin
      const destHtml = isLight
        ? `
          <div class="group relative inline-flex items-center justify-center select-none" style="white-space: nowrap !important; transform: translate(-50%, -100%);">
            <div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/95 border-2 border-rose-600 text-rose-900 text-[10px] font-bold shadow-xl backdrop-blur-md">
              <span>🏁</span>
              <span>Đích đến: ${selectedVehicleObj.destination}</span>
            </div>
            <div class="w-1.5 h-2.5 bg-rose-600 mx-auto -mt-0.5"></div>
          </div>
        `
        : isSatellite
        ? `
          <div class="group relative inline-flex items-center justify-center select-none" style="white-space: nowrap !important; transform: translate(-50%, -100%);">
            <div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950/95 border-2 border-rose-400 text-rose-300 text-[10px] font-bold shadow-[0_0_16px_rgba(244,63,94,0.7)] backdrop-blur-md">
              <span>🏁</span>
              <span>Đích đến: ${selectedVehicleObj.destination}</span>
            </div>
            <div class="w-1.5 h-2.5 bg-rose-400 mx-auto -mt-0.5"></div>
          </div>
        `
        : `
          <div class="group relative inline-flex items-center justify-center select-none" style="white-space: nowrap !important; transform: translate(-50%, -100%);">
            <div class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-950/95 border border-rose-400 text-rose-200 text-[10px] font-bold shadow-2xl backdrop-blur-md">
              <span>🏁</span>
              <span>Đích đến: ${selectedVehicleObj.destination}</span>
            </div>
            <div class="w-1.5 h-2.5 bg-rose-400 mx-auto -mt-0.5"></div>
          </div>
        `;

      const destIcon = L.divIcon({
        html: destHtml,
        className: 'custom-hub-marker',
        iconSize: [0, 0],
      });
      routeGroupRef.current?.addLayer(L.marker(selectedVehicleObj.destCoords, { icon: destIcon }));

      // Fit map strictly ONCE per vehicle selection
      if (lastFlewVehicleRef.current !== selectedVehicleObj.plate) {
        lastFlewVehicleRef.current = selectedVehicleObj.plate;
        const routeBounds = L.latLngBounds(selectedVehicleObj.waypoints);
        map.flyToBounds(routeBounds, { padding: [80, 80], maxZoom: 11, duration: 1.2 });
      }
    } else {
      lastFlewVehicleRef.current = null;
      // Nationwide Arteries Backbone
      const arterialRoute: [number, number][] = [
        [21.08, 105.80], // HN
        [20.88, 106.02], // HY
        [20.85, 106.68], // HP
        [18.675, 105.685], // Vinh
        [16.06, 108.22], // Da Nang
        [13.785, 109.215], // Quy Nhon
        [12.245, 109.195], // Nha Trang
        [11.08, 106.65], // Binh Duong
        [10.75, 106.68], // TP.HCM
        [10.04, 105.78], // Can Tho
      ];

      const arterialLine = L.polyline(arterialRoute, {
        color: isLight ? '#4F46E5' : isSatellite ? '#00E5FF' : '#0284C7',
        weight: isSatellite ? 3 : 2.5,
        opacity: isLight ? 0.65 : isSatellite ? 0.9 : 0.65,
        dashArray: '6, 6',
      });
      routeGroupRef.current?.addLayer(arterialLine);
    }

    // 4. Macro Hubs (Macro Overview)
    if (showDensity) {
      REGIONAL_MACRO_HUBS.forEach((macroHub) => {
        const isHigh = macroHub.status === 'HIGH_DENSITY';
        const radiusMeters = isHigh ? 36000 : 26000;
        const circleColor = isLight
          ? (isHigh ? '#E11D48' : '#0284C7')
          : isSatellite
          ? (isHigh ? '#FB7185' : '#38BDF8')
          : (isHigh ? '#F43F5E' : '#06B6D4');

        const circle = L.circle([macroHub.lat, macroHub.lng], {
          radius: radiusMeters,
          color: circleColor,
          fillColor: circleColor,
          fillOpacity: isLight ? 0.08 : isSatellite ? 0.15 : 0.06,
          weight: isLight ? 1.8 : isSatellite ? 2.2 : 1.4,
          dashArray: '4, 5',
        });
        macroGroupRef.current?.addLayer(circle);

        const pingColor = isLight
          ? (isHigh ? 'bg-rose-500' : 'bg-sky-500')
          : isSatellite
          ? (isHigh ? 'bg-rose-400' : 'bg-cyan-400')
          : (isHigh ? 'bg-rose-400' : 'bg-cyan-400');
        const dotColor = isLight
          ? (isHigh ? 'bg-rose-600' : 'bg-sky-600')
          : isSatellite
          ? (isHigh ? 'bg-rose-400' : 'bg-cyan-400')
          : (isHigh ? 'bg-rose-500' : 'bg-cyan-400');

        const html = isLight
          ? `
            <div class="group relative inline-flex items-center justify-center cursor-pointer select-none" style="white-space: nowrap !important; transform: translate(-50%, -50%);">
              <div class="relative inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/95 hover:bg-white border-2 ${
                isHigh
                  ? 'border-rose-500 hover:border-rose-600 shadow-lg shadow-rose-200/50'
                  : 'border-sky-500 hover:border-sky-600 shadow-lg shadow-sky-200/50'
              } backdrop-blur-md transition-all duration-200 group-hover:scale-105">
                <span class="relative flex h-2.5 w-2.5 shrink-0">
                  <span class="animate-ping absolute inline-flex h-full w-full rounded-full ${pingColor} opacity-75"></span>
                  <span class="relative inline-flex rounded-full h-2.5 w-2.5 ${dotColor}"></span>
                </span>
                <span class="text-xs font-bold tracking-tight text-slate-900 font-sans">${macroHub.province}</span>
                <span class="px-2 py-0.5 rounded-md text-[11px] font-mono font-bold ${
                  isHigh ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-sky-50 text-sky-700 border border-sky-200'
                }">
                  ${macroHub.ordersCount} đơn · ${macroHub.tonnage}T
                </span>
                <span class="text-[9px] text-indigo-700 font-bold bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 rounded">
                  Phóng to 🔍
                </span>
              </div>
            </div>
          `
          : isSatellite
          ? `
            <div class="group relative inline-flex items-center justify-center cursor-pointer select-none" style="white-space: nowrap !important; transform: translate(-50%, -50%);">
              <div class="relative inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-950/95 hover:bg-slate-900 border-2 ${
                isHigh
                  ? 'border-rose-400 shadow-[0_0_18px_rgba(244,63,94,0.7)]'
                  : 'border-cyan-400 shadow-[0_0_18px_rgba(6,182,212,0.7)]'
              } backdrop-blur-md transition-all duration-200 group-hover:scale-105">
                <span class="relative flex h-2.5 w-2.5 shrink-0">
                  <span class="animate-ping absolute inline-flex h-full w-full rounded-full ${pingColor} opacity-75"></span>
                  <span class="relative inline-flex rounded-full h-2.5 w-2.5 ${dotColor}"></span>
                </span>
                <span class="text-xs font-bold tracking-tight text-white font-sans drop-shadow-sm">${macroHub.province}</span>
                <span class="px-2 py-0.5 rounded-md text-[11px] font-mono font-bold ${
                  isHigh ? 'bg-rose-950/90 text-rose-200 border border-rose-500/70' : 'bg-cyan-950/90 text-cyan-200 border border-cyan-500/70'
                }">
                  ${macroHub.ordersCount} đơn · ${macroHub.tonnage}T
                </span>
                <span class="text-[9px] text-cyan-300 font-bold bg-cyan-950/90 border border-cyan-500/70 px-1.5 py-0.5 rounded">
                  Phóng to 🔍
                </span>
              </div>
            </div>
          `
          : `
            <div class="group relative inline-flex items-center justify-center cursor-pointer select-none" style="white-space: nowrap !important; transform: translate(-50%, -50%);">
              <div class="absolute -inset-1 rounded-full ${isHigh ? 'bg-rose-500' : 'bg-cyan-500'} blur-[6px] opacity-40 group-hover:opacity-80 transition-opacity pointer-events-none"></div>
              <div class="relative inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900/95 hover:bg-slate-900 border-2 ${
                isHigh ? 'border-rose-500/90 hover:border-rose-400' : 'border-cyan-500/90 hover:border-cyan-400'
              } shadow-2xl backdrop-blur-md transition-all duration-200 group-hover:scale-105">
                <span class="relative flex h-2.5 w-2.5 shrink-0">
                  <span class="animate-ping absolute inline-flex h-full w-full rounded-full ${pingColor} opacity-75"></span>
                  <span class="relative inline-flex rounded-full h-2.5 w-2.5 ${dotColor}"></span>
                </span>
                <span class="text-xs font-bold tracking-tight text-white font-sans">${macroHub.province}</span>
                <span class="px-2 py-0.5 rounded-md text-[11px] font-mono font-bold ${
                  isHigh ? 'bg-rose-500/25 text-rose-200 border border-rose-500/40' : 'bg-cyan-500/25 text-cyan-200 border border-cyan-500/40'
                }">
                  ${macroHub.ordersCount} đơn · ${macroHub.tonnage}T
                </span>
                <span class="text-[9px] text-cyan-300 font-bold bg-cyan-950/90 border border-cyan-700/60 px-1.5 py-0.5 rounded">
                  Phóng to 🔍
                </span>
              </div>
            </div>
          `;

        const icon = L.divIcon({ html, className: 'custom-cluster-marker', iconSize: [0, 0] });
        const marker = L.marker([macroHub.lat, macroHub.lng], { icon });

        marker.on('click', () => {
          setActiveRegion(macroHub.region);
          handleSelectVehicle(null);
          lastFlewVehicleRef.current = null;
          map.flyTo([macroHub.lat, macroHub.lng], macroHub.targetZoom, { duration: 1.2 });
        });

        macroGroupRef.current?.addLayer(marker);
      });
    }

    // 5. Detailed Clusters
    if (showDensity) {
      const visibleClusters = activeRegion === 'ALL'
        ? DEFAULT_CLUSTERS
        : DEFAULT_CLUSTERS.filter((c) => c.region === activeRegion);

      visibleClusters.forEach((cluster) => {
        const isHigh = cluster.status === 'HIGH_DENSITY';
        const radiusMeters = isHigh ? 18000 : 12000;
        const circleColor = isLight
          ? (isHigh ? '#E11D48' : '#0284C7')
          : isSatellite
          ? (isHigh ? '#FB7185' : '#38BDF8')
          : (isHigh ? '#F43F5E' : '#06B6D4');

        const circle = L.circle([cluster.lat, cluster.lng], {
          radius: radiusMeters,
          color: circleColor,
          fillColor: circleColor,
          fillOpacity: isLight ? (isHigh ? 0.08 : 0.04) : isSatellite ? (isHigh ? 0.14 : 0.08) : (isHigh ? 0.08 : 0.04),
          weight: isLight ? 1.6 : isSatellite ? 2 : 1.2,
          dashArray: '3, 4',
        });
        detailGroupRef.current?.addLayer(circle);

        const isSelected = selectedClusterId === cluster.id;
        const pingColor = isLight
          ? (isSelected ? 'bg-indigo-600' : isHigh ? 'bg-rose-500' : 'bg-sky-500')
          : isSatellite
          ? (isSelected ? 'bg-cyan-400' : isHigh ? 'bg-rose-400' : 'bg-cyan-400')
          : (isSelected ? 'bg-indigo-400' : isHigh ? 'bg-rose-400' : 'bg-cyan-400');
        const dotColor = isLight
          ? (isSelected ? 'bg-indigo-600' : isHigh ? 'bg-rose-600' : 'bg-sky-600')
          : isSatellite
          ? (isSelected ? 'bg-cyan-400' : isHigh ? 'bg-rose-400' : 'bg-cyan-400')
          : (isSelected ? 'bg-indigo-400' : isHigh ? 'bg-rose-500' : 'bg-cyan-400');
        const glowColor = isSelected ? 'bg-indigo-500' : isHigh ? 'bg-rose-500' : 'bg-cyan-500';

        const html = isLight
          ? `
            <div class="group relative inline-flex items-center justify-center cursor-pointer select-none" style="white-space: nowrap !important; transform: translate(-50%, -50%);">
              <div class="relative inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/95 hover:bg-white border-2 ${
                isSelected
                  ? 'border-indigo-600 ring-2 ring-indigo-200 shadow-lg'
                  : isHigh
                  ? 'border-rose-400 hover:border-rose-500 shadow-md shadow-rose-100/60'
                  : 'border-sky-400 hover:border-sky-500 shadow-md shadow-sky-100/60'
              } backdrop-blur-md transition-all duration-200 group-hover:scale-105">
                <span class="relative flex h-2 w-2 shrink-0">
                  <span class="animate-ping absolute inline-flex h-full w-full rounded-full ${pingColor} opacity-75"></span>
                  <span class="relative inline-flex rounded-full h-2 w-2 ${dotColor}"></span>
                </span>
                <span class="text-[11px] font-bold tracking-tight text-slate-800 font-sans">${cluster.province}</span>
                <span class="px-1.5 py-0.2 rounded-md text-[10px] font-mono font-bold ${
                  isSelected
                    ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                    : isHigh
                    ? 'bg-rose-50 text-rose-700 border border-rose-200'
                    : 'bg-sky-50 text-sky-700 border border-sky-200'
                }">
                  ${cluster.ordersCount} đơn
                </span>
              </div>
            </div>
          `
          : isSatellite
          ? `
            <div class="group relative inline-flex items-center justify-center cursor-pointer select-none" style="white-space: nowrap !important; transform: translate(-50%, -50%);">
              <div class="relative inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-950/95 hover:bg-slate-900 border-2 ${
                isSelected
                  ? 'border-cyan-300 ring-4 ring-cyan-500/60 shadow-[0_0_18px_rgba(6,182,212,0.8)]'
                  : isHigh
                  ? 'border-rose-400 shadow-[0_0_12px_rgba(244,63,94,0.6)]'
                  : 'border-cyan-400 shadow-[0_0_12px_rgba(6,182,212,0.6)]'
              } backdrop-blur-md transition-all duration-200 group-hover:scale-105">
                <span class="relative flex h-2 w-2 shrink-0">
                  <span class="animate-ping absolute inline-flex h-full w-full rounded-full ${pingColor} opacity-75"></span>
                  <span class="relative inline-flex rounded-full h-2 w-2 ${dotColor}"></span>
                </span>
                <span class="text-[11px] font-bold tracking-tight text-white font-sans drop-shadow-sm">${cluster.province}</span>
                <span class="px-1.5 py-0.2 rounded-md text-[10px] font-mono font-bold ${
                  isSelected
                    ? 'bg-cyan-900/90 text-cyan-200 border border-cyan-400'
                    : isHigh
                    ? 'bg-rose-950/90 text-rose-200 border border-rose-500/60'
                    : 'bg-cyan-950/90 text-cyan-200 border border-cyan-500/60'
                }">
                  ${cluster.ordersCount} đơn
                </span>
              </div>
            </div>
          `
          : `
            <div class="group relative inline-flex items-center justify-center cursor-pointer select-none" style="white-space: nowrap !important; transform: translate(-50%, -50%);">
              <div class="absolute -inset-1 rounded-full ${glowColor} blur-[4px] opacity-40 group-hover:opacity-75 transition-opacity pointer-events-none"></div>
              <div class="relative inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900/95 hover:bg-slate-900 border ${
                isSelected
                  ? 'border-indigo-400 ring-2 ring-indigo-500/50'
                  : isHigh
                  ? 'border-rose-500/80 hover:border-rose-400'
                  : 'border-cyan-500/80 hover:border-cyan-400'
              } shadow-xl backdrop-blur-md transition-all duration-200 group-hover:scale-105">
                <span class="relative flex h-2 w-2 shrink-0">
                  <span class="animate-ping absolute inline-flex h-full w-full rounded-full ${pingColor} opacity-75"></span>
                  <span class="relative inline-flex rounded-full h-2 w-2 ${dotColor}"></span>
                </span>
                <span class="text-[11px] font-bold tracking-tight text-white font-sans">${cluster.province}</span>
                <span class="px-1.5 py-0.2 rounded-md text-[10px] font-mono font-bold ${
                  isSelected
                    ? 'bg-indigo-50 text-indigo-200 border border-indigo-400/50'
                    : isHigh
                    ? 'bg-rose-500/25 text-rose-200 border border-rose-500/40'
                    : 'bg-cyan-500/25 text-cyan-200 border border-cyan-500/40'
                }">
                  ${cluster.ordersCount} đơn
                </span>
              </div>
            </div>
          `;

        const clusterIcon = L.divIcon({
          html,
          className: 'custom-cluster-marker',
          iconSize: [0, 0],
        });

        const marker = L.marker([cluster.lat, cluster.lng], { icon: clusterIcon });

        const popupHtml = isLight
          ? `
            <div class="p-2 min-w-[220px] text-xs font-sans select-none text-slate-800">
              <div class="flex items-center justify-between border-b border-slate-200 pb-1.5 mb-2">
                <div>
                  <div class="text-[9px] font-mono font-bold text-indigo-600 uppercase tracking-wider">CỤM GIAO NHẬN</div>
                  <div class="text-xs font-bold text-slate-900">${cluster.name}</div>
                </div>
                <span class="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">${cluster.province}</span>
              </div>
              <div class="space-y-1.5 text-slate-600 text-xs">
                <div class="flex justify-between items-center bg-slate-50 px-2 py-1 rounded border border-slate-100">
                  <span class="text-slate-500">Khối lượng vận tải:</span>
                  <strong class="text-indigo-700 font-mono font-bold">${cluster.tonnage} Tấn</strong>
                </div>
                <div class="flex justify-between items-center px-1">
                  <span class="text-slate-500">Số đơn đang giao:</span>
                  <strong class="text-slate-800 font-mono font-bold">${cluster.ordersCount} Đơn</strong>
                </div>
                <div class="flex justify-between items-center px-1">
                  <span class="text-slate-500">Xe tải TMS phục vụ:</span>
                  <strong class="text-emerald-700 font-mono font-bold">${cluster.trucksActive} Xe</strong>
                </div>
                <div class="flex justify-between items-center px-1">
                  <span class="text-slate-500">Tỷ lệ OTIF khu vực:</span>
                  <strong class="text-emerald-700 font-mono font-bold">${cluster.otifRate}%</strong>
                </div>
              </div>
              <div class="mt-2 pt-1.5 border-t border-slate-200 text-[10px] text-slate-500 flex items-center justify-between">
                <span>Khách hàng chính:</span>
                <span class="text-slate-900 font-semibold">${cluster.topClient}</span>
              </div>
            </div>
          `
          : isSatellite
          ? `
            <div class="p-2 min-w-[220px] text-xs font-sans select-none text-slate-100">
              <div class="flex items-center justify-between border-b border-slate-700/80 pb-1.5 mb-2">
                <div>
                  <div class="text-[9px] font-mono font-bold text-cyan-400 uppercase tracking-wider">CỤM GIAO NHẬN</div>
                  <div class="text-xs font-bold text-white">${cluster.name}</div>
                </div>
                <span class="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-cyan-950 text-cyan-300 border border-cyan-600/80">${cluster.province}</span>
              </div>
              <div class="space-y-1.5 text-slate-200 text-xs">
                <div class="flex justify-between items-center bg-slate-900/90 px-2 py-1 rounded border border-slate-700/80">
                  <span class="text-slate-300">Khối lượng vận tải:</span>
                  <strong class="text-cyan-300 font-mono font-bold">${cluster.tonnage} Tấn</strong>
                </div>
                <div class="flex justify-between items-center px-1">
                  <span class="text-slate-300">Số đơn đang giao:</span>
                  <strong class="text-white font-mono font-bold">${cluster.ordersCount} Đơn</strong>
                </div>
                <div class="flex justify-between items-center px-1">
                  <span class="text-slate-300">Xe tải TMS phục vụ:</span>
                  <strong class="text-emerald-400 font-mono font-bold">${cluster.trucksActive} Xe</strong>
                </div>
                <div class="flex justify-between items-center px-1">
                  <span class="text-slate-300">Tỷ lệ OTIF khu vực:</span>
                  <strong class="text-emerald-400 font-mono font-bold">${cluster.otifRate}%</strong>
                </div>
              </div>
              <div class="mt-2 pt-1.5 border-t border-slate-700/80 text-[10px] text-slate-300 flex items-center justify-between">
                <span>Khách hàng chính:</span>
                <span class="text-white font-semibold">${cluster.topClient}</span>
              </div>
            </div>
          `
          : `
            <div class="p-2 min-w-[220px] text-xs font-sans select-none text-slate-100">
              <div class="flex items-center justify-between border-b border-slate-700/80 pb-1.5 mb-2">
                <div>
                  <div class="text-[9px] font-mono font-bold text-cyan-400 uppercase tracking-wider">CỤM GIAO NHẬN</div>
                  <div class="text-xs font-bold text-white">${cluster.name}</div>
                </div>
                <span class="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-indigo-950 text-indigo-300 border border-indigo-700/80">${cluster.province}</span>
              </div>
              <div class="space-y-1.5 text-slate-300 text-xs">
                <div class="flex justify-between items-center bg-slate-800/60 px-2 py-1 rounded border border-slate-700/60">
                  <span class="text-slate-400">Khối lượng vận tải:</span>
                  <strong class="text-cyan-300 font-mono font-bold">${cluster.tonnage} Tấn</strong>
                </div>
                <div class="flex justify-between items-center px-1">
                  <span class="text-slate-400">Số đơn đang giao:</span>
                  <strong class="text-white font-mono font-bold">${cluster.ordersCount} Đơn</strong>
                </div>
                <div class="flex justify-between items-center px-1">
                  <span class="text-slate-400">Xe tải TMS phục vụ:</span>
                  <strong class="text-emerald-400 font-mono font-bold">${cluster.trucksActive} Xe</strong>
                </div>
                <div class="flex justify-between items-center px-1">
                  <span class="text-slate-400">Tỷ lệ OTIF khu vực:</span>
                  <strong class="text-emerald-400 font-mono font-bold">${cluster.otifRate}%</strong>
                </div>
              </div>
              <div class="mt-2 pt-1.5 border-t border-slate-700/80 text-[10px] text-slate-400 flex items-center justify-between">
                <span>Khách hàng chính:</span>
                <span class="text-white font-semibold">${cluster.topClient}</span>
              </div>
            </div>
          `;

        marker.bindPopup(popupHtml);
        marker.on('click', () => {
          if (onSelectClusterRef.current) onSelectClusterRef.current(cluster);
        });

        detailGroupRef.current?.addLayer(marker);
      });
    }

    // 6. Warehouse Hubs
    if (showHubs) {
      WAREHOUSE_HUBS.forEach((hub) => {
        const hubHtml = isLight
          ? `
            <div class="group relative inline-flex items-center justify-center cursor-pointer select-none" style="white-space: nowrap !important; transform: translate(-50%, -50%);">
              <div class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/95 hover:bg-white border-2 border-indigo-500 hover:border-indigo-600 shadow-md backdrop-blur-md transition-all duration-200 group-hover:scale-105">
                <span class="text-[11px]">🏢</span>
                <span class="text-[10px] font-mono font-bold tracking-wide text-indigo-900">${hub.code}</span>
                <span class="text-[8px] font-bold px-1 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">KHO</span>
              </div>
            </div>
          `
          : isSatellite
          ? `
            <div class="group relative inline-flex items-center justify-center cursor-pointer select-none" style="white-space: nowrap !important; transform: translate(-50%, -50%);">
              <div class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950/95 hover:bg-slate-900/95 border-2 border-indigo-400 shadow-[0_0_14px_rgba(129,140,248,0.7)] backdrop-blur-md transition-all duration-200 group-hover:scale-105">
                <span class="text-[11px]">🏢</span>
                <span class="text-[10px] font-mono font-bold tracking-wide text-indigo-200">${hub.code}</span>
                <span class="text-[8px] font-bold px-1 rounded bg-indigo-900/90 text-indigo-300 border border-indigo-500/70">KHO</span>
              </div>
            </div>
          `
          : `
            <div class="group relative inline-flex items-center justify-center cursor-pointer select-none" style="white-space: nowrap !important; transform: translate(-50%, -50%);">
              <div class="inline-flex items-center gap-1.5 px-2 py-0.8 rounded-lg bg-indigo-950/95 hover:bg-indigo-900/95 border border-indigo-400/70 hover:border-indigo-300 shadow-xl backdrop-blur-md transition-all duration-200 group-hover:scale-105">
                <span class="text-[11px]">🏢</span>
                <span class="text-[10px] font-mono font-bold tracking-wide text-indigo-200">${hub.code}</span>
                <span class="text-[8px] font-bold px-1 rounded bg-indigo-900/90 text-indigo-300 border border-indigo-700/60">KHO</span>
              </div>
            </div>
          `;

        const hubIcon = L.divIcon({
          html: hubHtml,
          className: 'custom-hub-marker',
          iconSize: [0, 0],
        });

        const marker = L.marker([hub.lat, hub.lng], { icon: hubIcon });

        const hubPopupHtml = isLight
          ? `
            <div class="p-2 min-w-[210px] text-xs font-sans select-none text-slate-800">
              <div class="flex items-center justify-between border-b border-slate-200 pb-1.5 mb-2">
                <div>
                  <div class="text-[9px] font-mono font-bold text-indigo-600 uppercase tracking-wider">KHO TỔNG &amp; ICD</div>
                  <div class="text-xs font-bold text-slate-900">${hub.name}</div>
                </div>
                <span class="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">${hub.code}</span>
              </div>
              <div class="space-y-1.5 text-slate-600 text-xs">
                <div class="flex justify-between items-center bg-slate-50 px-2 py-1 rounded border border-slate-100">
                  <span class="text-slate-500">Sức chứa thiết kế:</span>
                  <strong class="text-indigo-700 font-mono font-bold">${hub.capacity}</strong>
                </div>
                <div class="flex justify-between items-center px-1">
                  <span class="text-slate-500">Tồn kho khả dụng:</span>
                  <strong class="text-emerald-700 font-mono font-bold">${hub.available}</strong>
                </div>
              </div>
            </div>
          `
          : isSatellite
          ? `
            <div class="p-2 min-w-[210px] text-xs font-sans select-none text-slate-100">
              <div class="flex items-center justify-between border-b border-slate-700/80 pb-1.5 mb-2">
                <div>
                  <div class="text-[9px] font-mono font-bold text-indigo-400 uppercase tracking-wider">KHO TỔNG &amp; ICD</div>
                  <div class="text-xs font-bold text-white">${hub.name}</div>
                </div>
                <span class="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-indigo-950 text-indigo-300 border border-indigo-600">${hub.code}</span>
              </div>
              <div class="space-y-1.5 text-slate-200 text-xs">
                <div class="flex justify-between items-center bg-slate-900/90 px-2 py-1 rounded border border-slate-800">
                  <span class="text-slate-300">Sức chứa thiết kế:</span>
                  <strong class="text-cyan-300 font-mono font-bold">${hub.capacity}</strong>
                </div>
                <div class="flex justify-between items-center px-1">
                  <span class="text-slate-300">Tồn kho khả dụng:</span>
                  <strong class="text-emerald-400 font-mono font-bold">${hub.available}</strong>
                </div>
              </div>
            </div>
          `
          : `
            <div class="p-2 min-w-[210px] text-xs font-sans select-none text-slate-100">
              <div class="flex items-center justify-between border-b border-slate-700/80 pb-1.5 mb-2">
                <div>
                  <div class="text-[9px] font-mono font-bold text-indigo-400 uppercase tracking-wider">KHO TỔNG &amp; ICD</div>
                  <div class="text-xs font-bold text-white">${hub.name}</div>
                </div>
                <span class="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-indigo-950 text-indigo-300 border border-indigo-700/80">${hub.code}</span>
              </div>
              <div class="space-y-1.5 text-slate-300 text-xs">
                <div class="flex justify-between items-center bg-slate-800/60 px-2 py-1 rounded border border-slate-700/60">
                  <span class="text-slate-400">Sức chứa thiết kế:</span>
                  <strong class="text-cyan-300 font-mono font-bold">${hub.capacity}</strong>
                </div>
                <div class="flex justify-between items-center px-1">
                  <span class="text-slate-400">Tồn kho khả dụng:</span>
                  <strong class="text-emerald-400 font-mono font-bold">${hub.available}</strong>
                </div>
              </div>
            </div>
          `;

        marker.bindPopup(hubPopupHtml);
        hubGroupRef.current?.addLayer(marker);
      });
    }

    // 7. Fleet Trucks
    if (showFleet) {
      DEFAULT_LIVE_VEHICLES.forEach((truck) => {
        const isThisTruckSelected = activeVehiclePlate === truck.plate;

        const truckHtml = isLight
          ? `
            <div class="group relative inline-flex items-center justify-center cursor-pointer select-none" style="white-space: nowrap !important; transform: translate(-50%, -50%);">
              <div class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full shadow-md backdrop-blur-md transition-all duration-200 ${
                isThisTruckSelected
                  ? 'bg-white border-2 border-indigo-600 ring-4 ring-indigo-100 shadow-xl scale-110'
                  : 'bg-white/95 hover:bg-white border-2 border-slate-300 hover:border-indigo-400 shadow-md group-hover:scale-105'
              }">
                <span class="relative flex h-2 w-2 shrink-0">
                  <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75"></span>
                  <span class="relative inline-flex rounded-full h-2 w-2 bg-emerald-600"></span>
                </span>
                <span class="text-[10px] font-mono font-bold ${isThisTruckSelected ? 'text-indigo-700' : 'text-slate-900'} tracking-tight">${truck.plate}</span>
                <span class="text-[9px] font-mono font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">${truck.speed} km/h</span>
                ${isThisTruckSelected ? '<span class="text-[9px] bg-indigo-600 text-white font-bold px-1.5 py-0.2 rounded-full shadow-xs">Đang xem</span>' : ''}
              </div>
            </div>
          `
          : isSatellite
          ? `
            <div class="group relative inline-flex items-center justify-center cursor-pointer select-none" style="white-space: nowrap !important; transform: translate(-50%, -50%);">
              <div class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full backdrop-blur-md transition-all duration-200 ${
                isThisTruckSelected
                  ? 'bg-slate-950 border-2 border-amber-400 ring-4 ring-amber-400/50 shadow-[0_0_20px_rgba(251,191,36,0.8)] scale-110'
                  : 'bg-slate-950/95 hover:bg-slate-900 border-2 border-cyan-400 hover:border-emerald-400 shadow-[0_0_14px_rgba(6,182,212,0.6)] group-hover:scale-105'
              }">
                <span class="relative flex h-2 w-2 shrink-0">
                  <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span class="relative inline-flex rounded-full h-2 w-2 bg-emerald-400"></span>
                </span>
                <span class="text-[10px] font-mono font-bold ${isThisTruckSelected ? 'text-amber-300' : 'text-white'} tracking-tight drop-shadow-sm">${truck.plate}</span>
                <span class="text-[9px] font-mono font-bold text-emerald-300 bg-emerald-950/90 px-1.5 py-0.2 rounded border border-emerald-500/80">${truck.speed} km/h</span>
                ${isThisTruckSelected ? '<span class="text-[9px] bg-amber-400 text-slate-950 font-bold px-1.5 py-0.2 rounded-full shadow-xs">Đang xem</span>' : ''}
              </div>
            </div>
          `
          : `
            <div class="group relative inline-flex items-center justify-center cursor-pointer select-none" style="white-space: nowrap !important; transform: translate(-50%, -50%);">
              <div class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full shadow-2xl backdrop-blur-md transition-all duration-200 ${
                isThisTruckSelected
                  ? 'bg-sky-950 border-2 border-cyan-300 ring-4 ring-cyan-500/50 scale-110'
                  : 'bg-slate-950/95 hover:bg-slate-900 border border-sky-400/90 hover:border-emerald-400 group-hover:scale-105'
              }">
                <span class="relative flex h-2 w-2 shrink-0">
                  <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span class="relative inline-flex rounded-full h-2 w-2 bg-emerald-400"></span>
                </span>
                <span class="text-[10px] font-mono font-bold ${isThisTruckSelected ? 'text-white' : 'text-sky-200'} tracking-tight">${truck.plate}</span>
                <span class="text-[9px] font-mono font-bold text-emerald-300 bg-emerald-950/90 px-1.5 py-0.2 rounded border border-emerald-700/60">${truck.speed} km/h</span>
                ${isThisTruckSelected ? '<span class="text-[9px] bg-cyan-500 text-slate-950 font-bold px-1.5 py-0.2 rounded-full">Đang xem</span>' : ''}
              </div>
            </div>
          `;

        const truckIcon = L.divIcon({
          html: truckHtml,
          className: 'custom-truck-marker',
          iconSize: [0, 0],
        });

        const marker = L.marker([truck.lat, truck.lng], {
          icon: truckIcon,
          zIndexOffset: isThisTruckSelected ? 1000 : 0,
        });

        marker.on('click', () => {
          if (activeVehiclePlate === truck.plate) {
            handleSelectVehicle(null);
          } else {
            handleSelectVehicle(truck);
          }
        });

        const truckPopupHtml = isLight
          ? `
            <div class="p-2 min-w-[240px] text-xs font-sans select-none text-slate-800">
              <div class="flex items-center justify-between border-b border-slate-200 pb-1.5 mb-2">
                <div class="flex items-center gap-1.5">
                  <span class="text-sm">🚚</span>
                  <div>
                    <div class="text-xs font-mono font-bold text-indigo-700">${truck.plate}</div>
                    <div class="text-[10px] text-slate-500">${truck.driver} (${truck.phone})</div>
                  </div>
                </div>
                <span class="text-[10px] font-mono font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded">
                  ${truck.speed} KM/H
                </span>
              </div>
              <div class="space-y-1.5 text-slate-600 text-xs">
                <div class="flex justify-between items-center bg-slate-50 px-2 py-1 rounded border border-slate-100">
                  <span class="text-slate-500">Tải trọng:</span>
                  <strong class="text-indigo-700 font-mono font-bold">${truck.tonnage} Tấn</strong>
                </div>
                <div class="text-[11px] bg-slate-50 p-1.5 rounded border border-slate-100">
                  <div class="text-amber-800 font-medium truncate">📦 ${truck.cargo}</div>
                  <div class="text-slate-500 mt-0.5 truncate">🛣️ ${truck.route}</div>
                </div>
                <div class="flex justify-between items-center text-[11px] pt-0.5">
                  <span class="text-slate-500">Điểm đến:</span>
                  <strong class="text-slate-900 truncate max-w-[140px]">${truck.destination}</strong>
                </div>
                <div class="flex justify-between items-center text-[11px]">
                  <span class="text-slate-500">Dự kiến đến (ETA):</span>
                  <strong class="text-emerald-700 font-mono font-bold">${truck.eta}</strong>
                </div>
              </div>
            </div>
          `
          : isSatellite
          ? `
            <div class="p-2 min-w-[240px] text-xs font-sans select-none text-slate-100">
              <div class="flex items-center justify-between border-b border-slate-700/80 pb-1.5 mb-2">
                <div class="flex items-center gap-1.5">
                  <span class="text-sm">🚚</span>
                  <div>
                    <div class="text-xs font-mono font-bold text-cyan-300">${truck.plate}</div>
                    <div class="text-[10px] text-slate-300">${truck.driver} (${truck.phone})</div>
                  </div>
                </div>
                <span class="text-[10px] font-mono font-bold bg-emerald-950 text-emerald-300 border border-emerald-500/80 px-2 py-0.5 rounded">
                  ${truck.speed} KM/H
                </span>
              </div>
              <div class="space-y-1.5 text-slate-200 text-xs">
                <div class="flex justify-between items-center bg-slate-900/90 px-2 py-1 rounded border border-slate-800">
                  <span class="text-slate-300">Tải trọng:</span>
                  <strong class="text-cyan-300 font-mono font-bold">${truck.tonnage} Tấn</strong>
                </div>
                <div class="text-[11px] bg-slate-900/90 p-1.5 rounded border border-slate-800">
                  <div class="text-amber-300 font-medium truncate">📦 ${truck.cargo}</div>
                  <div class="text-slate-300 mt-0.5 truncate">🛣️ ${truck.route}</div>
                </div>
                <div class="flex justify-between items-center text-[11px] pt-0.5">
                  <span class="text-slate-300">Điểm đến:</span>
                  <strong class="text-white truncate max-w-[140px]">${truck.destination}</strong>
                </div>
                <div class="flex justify-between items-center text-[11px]">
                  <span class="text-slate-300">Dự kiến đến (ETA):</span>
                  <strong class="text-emerald-400 font-mono font-bold">${truck.eta}</strong>
                </div>
              </div>
            </div>
          `
          : `
            <div class="p-2 min-w-[240px] text-xs font-sans select-none text-slate-100">
              <div class="flex items-center justify-between border-b border-slate-700/80 pb-1.5 mb-2">
                <div class="flex items-center gap-1.5">
                  <span class="text-sm">🚚</span>
                  <div>
                    <div class="text-xs font-mono font-bold text-sky-300">${truck.plate}</div>
                    <div class="text-[10px] text-slate-400">${truck.driver} (${truck.phone})</div>
                  </div>
                </div>
                <span class="text-[10px] font-mono font-bold bg-emerald-950 text-emerald-300 border border-emerald-700/80 px-2 py-0.5 rounded">
                  ${truck.speed} KM/H
                </span>
              </div>
              <div class="space-y-1.5 text-slate-300 text-xs">
                <div class="flex justify-between items-center bg-slate-800/60 px-2 py-1 rounded border border-slate-700/60">
                  <span class="text-slate-400">Tải trọng:</span>
                  <strong class="text-cyan-300 font-mono font-bold">${truck.tonnage} Tấn</strong>
                </div>
                <div class="text-[11px] bg-slate-900/60 p-1.5 rounded border border-slate-800">
                  <div class="text-amber-300 font-medium truncate">📦 ${truck.cargo}</div>
                  <div class="text-slate-400 mt-0.5 truncate">🛣️ ${truck.route}</div>
                </div>
                <div class="flex justify-between items-center text-[11px] pt-0.5">
                  <span class="text-slate-400">Điểm đến:</span>
                  <strong class="text-white truncate max-w-[140px]">${truck.destination}</strong>
                </div>
                <div class="flex justify-between items-center text-[11px]">
                  <span class="text-slate-400">Dự kiến đến (ETA):</span>
                  <strong class="text-emerald-400 font-mono font-bold">${truck.eta}</strong>
                </div>
              </div>
            </div>
          `;

        marker.bindPopup(truckPopupHtml);
        fleetGroupRef.current?.addLayer(marker);
      });
    }

    // 8. Synchronize visibility of layer groups with current map zoom
    syncZoomLayers();

  }, [
    mapReady,
    mapStyle,
    isLight,
    isSatellite,
    selectedVehicleObj,
    activeVehiclePlate,
    selectedClusterId,
    activeRegion,
    viewFilter,
    showFleet,
    showHubs,
    showDensity,
    handleSelectVehicle,
  ]);

  // Quick FlyTo Regions
  const handleFlyTo = (region: 'WORLD' | 'ALL' | 'NORTH' | 'CENTRAL' | 'SOUTH' | 'MEKONG', lat: number, lng: number, zoom: number) => {
    setActiveRegion(region);
    handleSelectVehicle(null);
    lastFlewVehicleRef.current = null;
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([lat, lng], zoom, { duration: 1.2 });
    }
  };

  return (
    <div
      className={
        isFullscreen
          ? `fixed inset-0 z-[9999] w-screen h-screen flex flex-col justify-between overflow-hidden shadow-2xl transition-colors duration-300 ${
              isLight ? 'bg-slate-50' : 'bg-slate-950'
            }`
          : `relative w-full h-full min-h-[520px] flex-1 rounded-xl overflow-hidden shadow-2xl flex flex-col justify-between transition-colors duration-300 ${
              isLight ? 'bg-slate-100 border border-slate-200/90' : isSatellite ? 'bg-slate-950 border border-slate-700/80' : 'bg-slate-950 border border-slate-800'
            }`
      }
    >
      {/* Dynamic CSS injection for Leaflet DivIcon, Popups, and Basemap Tiles matching active mode */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
            .leaflet-container {
              background: ${isLight ? '#f1f5f9' : isSatellite ? '#0a0e17' : '#101520'} !important;
              font-family: inherit !important;
            }
            .dark-tiles .leaflet-tile {
              filter: brightness(0.96) contrast(1.04) !important;
            }
            .light-tiles .leaflet-tile {
              filter: brightness(1) contrast(1.02) !important;
            }
            .satellite-tiles .leaflet-tile {
              filter: contrast(1.08) brightness(1.02) saturate(1.06) !important;
            }
            .satellite-ref-tiles .leaflet-tile {
              filter: brightness(1.15) !important;
            }
            .custom-cluster-marker,
            .custom-hub-marker,
            .custom-truck-marker {
              background: transparent !important;
              border: none !important;
              white-space: nowrap !important;
              width: auto !important;
              height: auto !important;
              display: inline-block !important;
            }
            .leaflet-popup-content-wrapper {
              background: ${
                isLight
                  ? 'rgba(255, 255, 255, 0.98)'
                  : isSatellite
                  ? 'rgba(10, 15, 26, 0.96)'
                  : 'rgba(11, 15, 25, 0.95)'
              } !important;
              color: ${isLight ? '#0f172a' : '#f8fafc'} !important;
              border: 1px solid ${
                isLight
                  ? 'rgba(226, 232, 240, 0.95)'
                  : isSatellite
                  ? 'rgba(56, 189, 248, 0.45)'
                  : 'rgba(51, 65, 85, 0.7)'
              } !important;
              border-radius: 14px !important;
              box-shadow: ${
                isLight
                  ? '0 16px 32px -4px rgba(15, 23, 42, 0.12), 0 4px 8px -2px rgba(15, 23, 42, 0.06)'
                  : isSatellite
                  ? '0 20px 30px -5px rgba(0, 0, 0, 0.8), 0 0 25px rgba(6, 182, 212, 0.25)'
                  : '0 20px 30px -5px rgba(0, 0, 0, 0.7), 0 0 20px rgba(6, 182, 212, 0.1)'
              } !important;
              backdrop-filter: blur(16px) !important;
            }
            .leaflet-popup-tip {
              background: ${
                isLight
                  ? 'rgba(255, 255, 255, 0.98)'
                  : isSatellite
                  ? 'rgba(10, 15, 26, 0.96)'
                  : 'rgba(11, 15, 25, 0.95)'
              } !important;
              border: 1px solid ${
                isLight
                  ? 'rgba(226, 232, 240, 0.95)'
                  : isSatellite
                  ? 'rgba(56, 189, 248, 0.45)'
                  : 'rgba(51, 65, 85, 0.7)'
              } !important;
            }
            .leaflet-popup-content {
              margin: 8px 10px !important;
              line-height: 1.4 !important;
            }
            @keyframes conduitPulse {
              0% { stroke-dashoffset: 48; }
              100% { stroke-dashoffset: 0; }
            }
            .conduit-pulse {
              animation: conduitPulse 2.2s linear infinite;
            }
            @keyframes cyberBeaconFloat {
              0%, 100% { transform: translateY(0px); }
              50% { transform: translateY(-5px); }
            }
            .beacon-float {
              animation: cyberBeaconFloat 3s ease-in-out infinite;
            }
          `,
        }}
      />

      {/* 1. TOP FLOATING UNIFIED HUD HEADER */}
      <div className="absolute top-2.5 left-2.5 right-2.5 z-[1000] flex items-center justify-between pointer-events-none gap-2 overflow-x-auto no-scrollbar py-0.5">
        {/* Left: Perspective Switcher (2.5D Digital Twin vs 2D Tactical GIS) */}
        <div
          className={`pointer-events-auto flex items-center gap-1 p-1 rounded-xl border backdrop-blur-md shadow-lg text-[10px] font-semibold shrink-0 transition-colors duration-200 ${
            isLight && perspective === '2D'
              ? 'bg-white/95 border-slate-200/90 text-slate-800'
              : 'bg-[#060e1e]/95 border-cyan-500/40 text-white shadow-[0_0_20px_rgba(6,182,212,0.2)]'
          }`}
        >
          <button
            onClick={() => setPerspectiveMode('3D')}
            className={`px-2.5 py-1 rounded-lg transition flex items-center gap-1.5 cursor-pointer ${
              perspective === '3D'
                ? 'bg-gradient-to-r from-cyan-600 to-sky-500 text-white font-bold shadow-[0_0_12px_rgba(6,182,212,0.5)]'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
            title="Chuyển sang Phối cảnh 2.5D Digital Twin (Khối nổi không gian & Bản đồ số)"
          >
            <Sparkles className="w-3 h-3 text-cyan-200 animate-pulse" />
            <span>⚡ 2.5D Digital Twin</span>
          </button>
          <button
            onClick={() => setPerspectiveMode('2D')}
            className={`px-2.5 py-1 rounded-lg transition flex items-center gap-1.5 cursor-pointer ${
              perspective === '2D'
                ? 'bg-indigo-600 text-white font-bold shadow-md'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
            title="Chuyển sang Bản đồ chiến thuật 2D thực tế (Leaflet GIS vệ tinh & đường bộ)"
          >
            <Navigation className="w-3 h-3 text-indigo-300" />
            <span>🗺️ 2D Tactical GIS</span>
          </button>
        </div>

        {/* Center: Layer Selector Pills matching "手绘地图 - 图层可选" */}
        <div
          className={`pointer-events-auto flex items-center gap-1 p-1 rounded-xl border backdrop-blur-md shadow-md text-[10px] font-semibold shrink-0 transition-colors duration-200 ${
            isLight && perspective === '2D'
              ? 'bg-white/95 border-slate-200/90'
              : 'bg-[#060e1e]/90 border-slate-700/80 shadow-xl'
          }`}
        >
          <button
            onClick={() => setViewFilter('ALL')}
            className={`px-2.5 py-1 rounded-lg transition flex items-center gap-1 cursor-pointer ${
              viewFilter === 'ALL'
                ? 'bg-indigo-600 text-white font-bold shadow-xs'
                : isLight && perspective === '2D'
                ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Layers className="w-3 h-3" /> Tất cả
          </button>
          <button
            onClick={() => setViewFilter('FLEET')}
            className={`px-2.5 py-1 rounded-lg transition flex items-center gap-1 cursor-pointer ${
              viewFilter === 'FLEET'
                ? 'bg-sky-600 text-white font-bold shadow-xs'
                : isLight && perspective === '2D'
                ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Truck className="w-3 h-3 text-sky-400" /> Đội xe ({DEFAULT_LIVE_VEHICLES.length})
          </button>
          <button
            onClick={() => setViewFilter('HUBS')}
            className={`px-2.5 py-1 rounded-lg transition flex items-center gap-1 cursor-pointer ${
              viewFilter === 'HUBS'
                ? 'bg-indigo-600 text-white font-bold shadow-xs'
                : isLight && perspective === '2D'
                ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Building2 className="w-3 h-3 text-indigo-400" /> Kho &amp; Hubs ({WAREHOUSE_HUBS.length})
          </button>
          <button
            onClick={() => setViewFilter('DENSITY')}
            className={`px-2.5 py-1 rounded-lg transition flex items-center gap-1 cursor-pointer ${
              viewFilter === 'DENSITY'
                ? 'bg-rose-600 text-white font-bold shadow-xs'
                : isLight && perspective === '2D'
                ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Radio className="w-3 h-3 text-rose-400" /> Mật độ đơn
          </button>
        </div>

        {/* Right: Quick Region FlyTo Buttons */}
        <div
          className={`pointer-events-auto flex items-center gap-0.5 p-1 rounded-xl border backdrop-blur-md shadow-md text-[10px] font-semibold shrink-0 transition-colors duration-200 ${
            isLight && perspective === '2D'
              ? 'bg-white/95 border-slate-200/90'
              : 'bg-[#060e1e]/90 border-slate-700/80 shadow-xl'
          }`}
        >
          {(
            [
              { id: 'WORLD', name: '🌍 Thế Giới', lat: 20.0, lng: 105.0, zoom: 2 },
              { id: 'ALL', name: '🇻🇳 Toàn Quốc', lat: 15.8, lng: 107.5, zoom: 6 },
              { id: 'NORTH', name: 'Bắc Bộ', lat: 21.0, lng: 106.0, zoom: 8.5 },
              { id: 'CENTRAL', name: 'Đà Nẵng', lat: 16.05, lng: 108.2, zoom: 9 },
              { id: 'SOUTH', name: 'Nam Bộ', lat: 10.8, lng: 106.8, zoom: 8.8 },
              { id: 'MEKONG', name: 'ĐBSCL', lat: 10.1, lng: 105.7, zoom: 9 },
            ] as const
          ).map((r) => (
            <button
              key={r.id}
              onClick={() => handleFlyTo(r.id, r.lat, r.lng, r.zoom)}
              className={`px-2 py-1 rounded transition cursor-pointer ${
                activeRegion === r.id
                  ? 'bg-blue-600 text-white shadow-xs font-bold'
                  : isLight && perspective === '2D'
                  ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              {r.name}
            </button>
          ))}
        </div>
      </div>

      {/* 1.1 ACTIVE VEHICLE ROUTE FLOATING HUD */}
      {selectedVehicleObj && (
        <div
          className="absolute top-13 left-2.5 right-2.5 z-[1001] pointer-events-auto rounded-xl p-2.5 border shadow-2xl backdrop-blur-md flex items-center justify-between gap-3 animate-in fade-in duration-200 bg-[#060e1e]/95 border-cyan-500/80 text-white"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-sm shrink-0 border bg-cyan-950 border-cyan-500/50 text-cyan-300">
              🚚
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono font-bold text-xs text-white">
                  {selectedVehicleObj.plate}
                </span>
                <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded border bg-emerald-950 text-emerald-300 border-emerald-700/60">
                  {selectedVehicleObj.speed} KM/H
                </span>
                <span className="text-[11px] text-slate-300">
                  Tài xế: <strong className="text-white">{selectedVehicleObj.driver}</strong> ({selectedVehicleObj.phone})
                </span>
              </div>
              <div className="text-[10px] flex items-center gap-1.5 mt-0.5 flex-wrap text-slate-300">
                <span className="font-medium text-emerald-400">
                  Khởi hành: {selectedVehicleObj.originName}
                </span>
                <span className="text-slate-400">➔</span>
                <span className="font-medium text-cyan-300">
                  Đến: {selectedVehicleObj.destination}
                </span>
                <span>
                  · Hàng: <strong className="text-amber-300">{selectedVehicleObj.cargo}</strong> ({selectedVehicleObj.tonnage}T)
                </span>
                <span>
                  · ETA: <strong className="font-mono text-emerald-300">{selectedVehicleObj.eta}</strong>
                </span>
              </div>
            </div>
          </div>
          <button
            onClick={() => handleSelectVehicle(null)}
            className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition flex items-center gap-1 cursor-pointer shrink-0 shadow-sm bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white border-slate-600"
          >
            ✕ Đóng chặng đường
          </button>
        </div>
      )}

      {/* 2. PERSPECTIVE MODE A: 2.5D DIGITAL TWIN SVG STAGE (Modeled directly after reference image) */}
      <div
        className={`absolute inset-0 w-full h-full transition-opacity duration-300 ${
          perspective === '3D' ? 'opacity-100 z-10 pointer-events-auto' : 'opacity-0 z-0 pointer-events-none'
        } bg-[#060c18] overflow-hidden flex items-center justify-center`}
      >
        {/* Ambient Grid and Radar Rings */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#08172c_1px,transparent_1px),linear-gradient(to_bottom,#08172c_1px,transparent_1px)] bg-[size:44px_44px] opacity-35" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[720px] h-[720px] rounded-full border border-cyan-500/10 pointer-events-none" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full border border-cyan-500/15 pointer-events-none" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] rounded-full border border-cyan-500/20 pointer-events-none" />

        {/* 2.5D SVG Isometric Scene */}
        <svg
          viewBox="0 0 1000 620"
          className="w-full h-full max-h-[640px] select-none z-1"
          style={{ filter: 'drop-shadow(0 20px 30px rgba(0,0,0,0.8))' }}
        >
          <defs>
            {/* Neon Cyan Glow Filter */}
            <filter id="neon-glow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="strong-glow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="6" result="blur1" />
              <feGaussianBlur stdDeviation="2" result="blur2" />
              <feMerge>
                <feMergeNode in="blur1" />
                <feMergeNode in="blur2" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            {/* Terrain Surface Gradient */}
            <linearGradient id="terrain-surface" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0d2346" />
              <stop offset="50%" stopColor="#08182f" />
              <stop offset="100%" stopColor="#050e1c" />
            </linearGradient>

            {/* Extruded Slab Side Wall Gradient */}
            <linearGradient id="terrain-side" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#071b33" />
              <stop offset="100%" stopColor="#02060e" />
            </linearGradient>

            {/* Mountain Gradient (Emerald to Cyan matching "油麻山" in photo) */}
            <linearGradient id="mountain-emerald" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#00f5a0" />
              <stop offset="45%" stopColor="#00d8f6" />
              <stop offset="100%" stopColor="#03253e" />
            </linearGradient>

            {/* Pulse Route Gradient */}
            <linearGradient id="cyan-conduit" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="50%" stopColor="#00f0ff" />
              <stop offset="100%" stopColor="#0284c7" />
            </linearGradient>
          </defs>

          {/* 1. Base Drop Shadow */}
          <polygon
            points="100,500 280,590 550,580 870,490 910,420 740,360 480,360 200,420"
            fill="#010409"
            opacity="0.95"
          />

          {/* 2. Extruded 3D Isometric Side Walls (creates physical slab thickness) */}
          <polygon
            points="110,490 110,440 280,525 280,575"
            fill="url(#terrain-side)"
            stroke="#00f0ff"
            strokeWidth="1.2"
            strokeOpacity="0.4"
          />
          <polygon
            points="280,575 280,525 550,515 550,565"
            fill="url(#terrain-side)"
            stroke="#00f0ff"
            strokeWidth="1.2"
            strokeOpacity="0.5"
          />
          <polygon
            points="550,565 550,515 860,430 860,480"
            fill="url(#terrain-side)"
            stroke="#00f0ff"
            strokeWidth="1.2"
            strokeOpacity="0.4"
          />

          {/* Circuit Grid on Side Wall */}
          <line x1="200" y1="465" x2="200" y2="540" stroke="#00f0ff" strokeWidth="0.8" strokeOpacity="0.3" />
          <line x1="410" y1="520" x2="410" y2="570" stroke="#00f0ff" strokeWidth="0.8" strokeOpacity="0.3" />
          <line x1="700" y1="470" x2="700" y2="520" stroke="#00f0ff" strokeWidth="0.8" strokeOpacity="0.3" />

          {/* 3. Top 3D Terrain Face (Vietnam Corridor Peninsula in Isometric) */}
          <polygon
            points="110,440 280,525 550,515 860,430 890,360 740,310 480,310 200,360"
            fill="url(#terrain-surface)"
            stroke="#00f0ff"
            strokeWidth="2.5"
            filter="url(#neon-glow)"
          />

          {/* 4. Topographical Contour Elevation Rings */}
          <path
            d="M 180,410 Q 320,470 510,460 T 800,390"
            fill="none"
            stroke="#00f0ff"
            strokeWidth="1.2"
            strokeDasharray="4 5"
            strokeOpacity="0.3"
          />
          <path
            d="M 230,380 Q 350,440 530,430 T 750,360"
            fill="none"
            stroke="#00f0ff"
            strokeWidth="1.2"
            strokeDasharray="4 5"
            strokeOpacity="0.25"
          />
          <path
            d="M 280,350 Q 380,400 550,390 T 710,340"
            fill="none"
            stroke="#00f0ff"
            strokeWidth="1.2"
            strokeDasharray="3 4"
            strokeOpacity="0.2"
          />

          {/* 5. Waterways & Coastal Sea Shipping Conduits */}
          {/* River flow */}
          <path
            d="M 330,120 Q 360,170 380,230 T 450,280 T 560,340"
            fill="none"
            stroke="#00d8f6"
            strokeWidth="3"
            strokeOpacity="0.65"
          />
          <text x="385" y="240" fill="#38bdf8" fontSize="9" fontWeight="bold" fontFamily="sans-serif">
            河流 · SÔNG HỒNG
          </text>

          {/* Maritime coastal line */}
          <path
            d="M 450,145 C 570,200 680,290 645,440"
            fill="none"
            stroke="#0284c7"
            strokeWidth="2"
            strokeDasharray="6 8"
            strokeOpacity="0.5"
          />

          {/* 6. Stylized Mountain Peaks ("油麻山" / Cụm Đèo Hải Vân) */}
          <g className="cursor-pointer" onClick={() => setActiveHoloCard(DIGITAL_TWIN_LANDMARKS[0])}>
            <ellipse cx="560" cy="275" rx="75" ry="35" fill="#002b36" opacity="0.6" />
            {/* Peak 1 (back left) */}
            <polygon points="505,275 535,210 565,275" fill="url(#mountain-emerald)" opacity="0.85" filter="url(#neon-glow)" />
            {/* Peak 2 (tallest center) */}
            <polygon points="535,270 570,180 605,270" fill="url(#mountain-emerald)" opacity="0.95" filter="url(#neon-glow)" />
            {/* Peak 3 (right) */}
            <polygon points="575,275 605,225 635,275" fill="url(#mountain-emerald)" opacity="0.8" filter="url(#neon-glow)" />
            {/* Mountain contour bands */}
            <path d="M 520,248 Q 568,232 612,252" fill="none" stroke="#67e8f9" strokeWidth="1.2" strokeOpacity="0.85" />
            <path d="M 545,216 Q 570,205 595,218" fill="none" stroke="#a7f3d0" strokeWidth="1.2" strokeOpacity="0.9" />
            {/* Mountain Badge Pill */}
            <g transform="translate(610, 200)">
              <rect x="0" y="0" width="145" height="24" rx="12" fill="#031f28" stroke="#00f0ff" strokeWidth="1.5" />
              <text x="12" y="16" fill="#00f0ff" fontSize="10" fontWeight="bold" fontFamily="sans-serif">
                🏔️ 景区 油麻山 · HẢI VÂN
              </text>
            </g>
          </g>

          {/* 7. Transport Express Arteries (Primary Highway CT01 / QL1A) */}
          {/* Wide ambient conduit glow */}
          <path
            d="M 330,135 C 380,185 430,225 530,275 C 580,310 635,375 620,430 C 605,470 540,500 480,520"
            fill="none"
            stroke="#00f0ff"
            strokeWidth="8"
            strokeOpacity="0.15"
          />
          {/* Animated flowing pulse conduit */}
          <path
            d="M 330,135 C 380,185 430,225 530,275 C 580,310 635,375 620,430 C 605,470 540,500 480,520"
            fill="none"
            stroke="url(#cyan-conduit)"
            strokeWidth="3.2"
            strokeDasharray="10 14"
            className="conduit-pulse"
          />

          {/* 8. Railway / Metro Line (Matching "地铁 21号线" in reference image) */}
          <path
            d="M 355,148 C 395,198 445,238 540,288 C 590,320 615,385 600,425"
            fill="none"
            stroke="#ef4444"
            strokeWidth="2.5"
            strokeDasharray="6 6"
          />
          <g transform="translate(605, 305)" className="cursor-pointer">
            <rect x="0" y="0" width="95" height="20" rx="10" fill="#991b1b" stroke="#f87171" strokeWidth="1" />
            <text x="8" y="14" fill="#ffffff" fontSize="9" fontWeight="bold" fontFamily="sans-serif">
              🚄 地铁 21号线
            </text>
          </g>

          {/* 9. Eco Nature / Ancient Tree Pin (Matching "古树 古榕树 120岁" in reference) */}
          <g
            transform="translate(460, 185)"
            className="cursor-pointer hover:scale-105 transition-transform"
            onClick={() => setActiveHoloCard(DIGITAL_TWIN_LANDMARKS[0])}
          >
            <circle cx="10" cy="10" r="13" fill="#064e3b" stroke="#34d399" strokeWidth="1.5" />
            <text x="3.5" y="15" fontSize="13">🌳</text>
            <rect x="26" y="0" width="125" height="20" rx="10" fill="#022c22" stroke="#10b981" strokeWidth="1" />
            <text x="34" y="14" fill="#6ee7b7" fontSize="9" fontWeight="bold" fontFamily="sans-serif">
              古树 · RỪNG ĐẦU NGUỒN (120Y)
            </text>
          </g>

          {/* 10. Reservoir Pin (Matching "水库 金坑水库" in reference) */}
          <g transform="translate(320, 205)" className="cursor-pointer">
            <rect x="0" y="0" width="110" height="20" rx="10" fill="#082f49" stroke="#38bdf8" strokeWidth="1" />
            <text x="8" y="14" fill="#7dd3fc" fontSize="9" fontWeight="bold" fontFamily="sans-serif">
              💧 水库 · HỒ HÒA BÌNH
            </text>
          </g>

          {/* 11. 3D Floating Landmark Beacons (Clickable) */}
          {DIGITAL_TWIN_LANDMARKS.map((landmark) => {
            const isSelected = activeHoloCard?.id === landmark.id;
            return (
              <g
                key={landmark.id}
                transform={`translate(${landmark.x}, ${landmark.y})`}
                className="cursor-pointer group"
                onClick={() => {
                  setActiveHoloCard(landmark);
                  const cluster = DEFAULT_CLUSTERS.find((c) => c.id === landmark.clusterId);
                  if (cluster && onSelectClusterRef.current) {
                    onSelectClusterRef.current(cluster);
                  }
                }}
              >
                {/* Sonar ground beacon ring */}
                <ellipse cx="0" cy="0" rx="14" ry="7" fill="none" stroke="#00f0ff" strokeWidth="1.5" opacity="0.8" />
                <ellipse cx="0" cy="0" rx="6" ry="3" fill="#00f0ff" opacity="0.9" />

                {/* Vertical holographic laser beam */}
                <line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="-32"
                  stroke={isSelected ? '#00f0ff' : '#38bdf8'}
                  strokeWidth={isSelected ? '2' : '1.2'}
                  strokeDasharray="3 3"
                />

                {/* Floating badge pill */}
                <g transform="translate(-60, -56)" className="beacon-float">
                  <rect
                    x="0"
                    y="0"
                    width="120"
                    height="24"
                    rx="12"
                    fill={isSelected ? '#083344' : '#061325'}
                    stroke={isSelected ? '#00f0ff' : '#0284c7'}
                    strokeWidth={isSelected ? '2' : '1'}
                    filter={isSelected ? 'url(#strong-glow)' : 'none'}
                  />
                  <text
                    x="60"
                    y="15"
                    fill={isSelected ? '#ffffff' : '#7dd3fc'}
                    fontSize="9.5"
                    fontWeight="bold"
                    textAnchor="middle"
                    fontFamily="sans-serif"
                  >
                    {landmark.category === 'PORT' ? '🚢 ' : landmark.category === 'MOUNTAIN' ? '🏔️ ' : '🏢 '}
                    {landmark.name.split('&')[0].trim()}
                  </text>
                </g>
              </g>
            );
          })}

          {/* 12. Animated Moving Fleet Trucks in 2.5D */}
          {ISOMETRIC_FLEET_TRUCKS.map((trk) => {
            const isVehicleSelected = selectedVehicleObj?.plate === trk.plate;
            return (
              <g
                key={trk.plate}
                transform={`translate(${trk.x}, ${trk.y})`}
                className="cursor-pointer group"
                onClick={() => {
                  const fullVehicle = DEFAULT_LIVE_VEHICLES.find((v) => v.plate === trk.plate) || null;
                  handleSelectVehicle(isVehicleSelected ? null : fullVehicle);
                }}
              >
                {/* Truck marker halo */}
                <circle cx="0" cy="0" r="10" fill="#065f46" opacity="0.8" />
                <circle
                  cx="0"
                  cy="0"
                  r="6"
                  fill="#10b981"
                  stroke="#ffffff"
                  strokeWidth="1.5"
                  filter="url(#neon-glow)"
                />
                {/* Plate & speed badge */}
                <g transform="translate(-40, -26)">
                  <rect
                    x="0"
                    y="0"
                    width="80"
                    height="18"
                    rx="9"
                    fill={isVehicleSelected ? '#047857' : '#022c22'}
                    stroke={isVehicleSelected ? '#34d399' : '#059669'}
                    strokeWidth="1"
                  />
                  <text
                    x="40"
                    y="12"
                    fill="#a7f3d0"
                    fontSize="8.5"
                    fontFamily="monospace"
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    🚚 {trk.plate}
                  </text>
                </g>
              </g>
            );
          })}
        </svg>

        {/* 13. FLOATING HOLOGRAPHIC LANDMARK CARD - MODELED DIRECTLY ON REFERENCE IMAGE "油麻山" CARD */}
        {activeHoloCard && (
          <div
            className="absolute bottom-12 left-3 sm:left-4 z-[1002] w-84 sm:w-96 rounded-xl border border-cyan-400/60 bg-[#060e1d]/95 backdrop-blur-xl shadow-[0_0_35px_rgba(6,182,212,0.35)] text-white overflow-hidden animate-in fade-in zoom-in-95 duration-200"
          >
            {/* Top cyber bar with glowing indicator & close button */}
            <div className="flex items-center justify-between px-3 py-2 bg-gradient-to-r from-cyan-950/90 via-slate-900/90 to-cyan-950/90 border-b border-cyan-500/40">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping shrink-0" />
                <span className="font-bold text-xs uppercase tracking-wide truncate text-cyan-200">
                  {activeHoloCard.name}
                </span>
              </div>
              <button
                onClick={() => setActiveHoloCard(null)}
                className="w-5 h-5 rounded flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer shrink-0"
                title="Đóng cửa sổ"
              >
                ✕
              </button>
            </div>

            {/* Drone/Radar Photographic View with Video Play Overlay */}
            <div className="relative w-full h-34 bg-slate-950 overflow-hidden group">
              <img
                src={activeHoloCard.image}
                alt={activeHoloCard.name}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              {/* Scanline overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#060e1d] via-transparent to-transparent pointer-events-none" />

              {/* Top telemetry tags on photo */}
              <div className="absolute top-2 left-2 flex items-center gap-1.5">
                <span className="text-[9px] font-mono font-bold bg-cyan-950/90 text-cyan-300 border border-cyan-400/60 px-1.5 py-0.5 rounded backdrop-blur-xs flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                  {activeHoloCard.badge}
                </span>
                <span className="text-[9px] font-mono text-slate-300 bg-black/60 px-1.5 py-0.5 rounded backdrop-blur-xs">
                  4K DRONE / SATELLITE
                </span>
              </div>

              {/* Center Video Play Icon */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-10 h-10 rounded-full bg-black/60 border border-cyan-400/80 flex items-center justify-center text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.6)] backdrop-blur-xs">
                  <Play className="w-4 h-4 fill-cyan-300 ml-0.5" />
                </div>
              </div>

              {/* Speed & status watermark */}
              <div className="absolute bottom-2 right-2 text-right">
                <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-950/80 border border-emerald-500/50 px-1.5 py-0.5 rounded">
                  {activeHoloCard.status}
                </span>
              </div>
            </div>

            {/* Content: Specs Grid & Description */}
            <div className="p-3 space-y-2">
              {/* 2x2 Telemetry Grid */}
              <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                <div className="bg-slate-900/80 border border-cyan-500/20 rounded p-1.5">
                  <span className="text-slate-400 block text-[9px]">Sản Lượng Vận Hành</span>
                  <span className="font-mono font-bold text-cyan-300 text-xs">{activeHoloCard.throughput}</span>
                </div>
                <div className="bg-slate-900/80 border border-cyan-500/20 rounded p-1.5">
                  <span className="text-slate-400 block text-[9px]">Năng Lực Thiết Kế</span>
                  <span className="font-mono font-bold text-emerald-400 text-xs">{activeHoloCard.capacity}</span>
                </div>
                <div className="bg-slate-900/80 border border-cyan-500/20 rounded p-1.5">
                  <span className="text-slate-400 block text-[9px]">Xe Phục Vụ / Tuyến</span>
                  <span className="font-mono font-bold text-white text-xs">{activeHoloCard.trucks} Xe Trực Tuyến</span>
                </div>
                <div className="bg-slate-900/80 border border-cyan-500/20 rounded p-1.5">
                  <span className="text-slate-400 block text-[9px]">Tỷ Lệ Đúng Hạn SLA</span>
                  <span className="font-mono font-bold text-amber-300 text-xs">OTIF {activeHoloCard.otif}%</span>
                </div>
              </div>

              {/* Description text matching reference image */}
              <p className="text-[10px] text-slate-300 leading-relaxed border-t border-slate-800/80 pt-1.5">
                <strong className="text-cyan-300 font-semibold">Tóm tắt: </strong>
                {activeHoloCard.desc}
              </p>

              {/* Geographic location & GPS coords */}
              <div className="flex items-center justify-between text-[9px] font-mono text-slate-400 pt-1 border-t border-slate-800/80">
                <span className="truncate">📍 {activeHoloCard.location}</span>
                <span className="text-cyan-400 shrink-0 font-bold">{activeHoloCard.coords}</span>
              </div>

              {/* Action buttons */}
              <div className="flex items-center gap-2 pt-1">
                <button
                  onClick={() => {
                    const cluster = DEFAULT_CLUSTERS.find((c) => c.id === activeHoloCard.clusterId);
                    if (cluster && onSelectClusterRef.current) {
                      onSelectClusterRef.current(cluster);
                    }
                  }}
                  className="flex-1 py-1 px-2 rounded bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-[10px] transition text-center cursor-pointer shadow-sm shadow-cyan-900/40"
                >
                  🔍 Chọn Cụm KCN Này
                </button>
                <button
                  onClick={() => {
                    setPerspectiveMode('2D');
                    handleFlyTo(activeHoloCard.targetRegion, activeHoloCard.lat, activeHoloCard.lng, 9);
                  }}
                  className="py-1 px-2.5 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/40 font-bold text-[10px] transition cursor-pointer"
                >
                  🗺️ Xem Bản Đồ 2D
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 3. PERSPECTIVE MODE B: REAL 2D LEAFLET GIS MAP CONTAINER */}
      <div
        ref={mapContainerRef}
        className={`absolute inset-0 w-full h-full transition-opacity duration-300 ${
          perspective === '2D' ? 'opacity-100 z-1 pointer-events-auto' : 'opacity-0 z-0 pointer-events-none'
        } ${isLight ? 'bg-[#f1f5f9]' : isSatellite ? 'bg-[#0a0e17]' : 'bg-[#101520]'}`}
      />

      {/* 4. BOTTOM FLOATING CONTROLS & SWITCHERS */}
      <div className="absolute bottom-2.5 left-2.5 right-2.5 z-[1000] flex items-center justify-between pointer-events-none flex-wrap gap-2">
        {/* Left: Mode Context Controls */}
        {perspective === '2D' ? (
          /* Basemap Selector (Chế độ Sáng / Chế độ Tối / Vệ Tinh) in 2D mode */
          <div
            className={`pointer-events-auto flex items-center gap-1 p-1 rounded-xl border backdrop-blur-md shadow-md text-[10px] font-semibold transition-colors duration-200 ${
              isLight
                ? 'bg-white/95 border-slate-200/90 text-slate-700'
                : 'bg-[#060e1e]/90 border-slate-700/80 text-slate-300 shadow-xl'
            }`}
          >
            <button
              onClick={() => setMapStyle('DARK')}
              className={`px-2.5 py-1 rounded-lg transition flex items-center gap-1 cursor-pointer ${
                mapStyle === 'DARK'
                  ? 'bg-indigo-600 text-white font-bold shadow-xs'
                  : 'hover:bg-slate-800 hover:text-white text-slate-300'
              }`}
              title="Chế độ nền tối chuyên sâu chuẩn phòng điều hành"
            >
              <Moon className="w-3 h-3 text-cyan-300" /> Chế độ Tối
            </button>
            <button
              onClick={() => setMapStyle('LIGHT')}
              className={`px-2.5 py-1 rounded-lg transition flex items-center gap-1 cursor-pointer ${
                mapStyle === 'LIGHT'
                  ? 'bg-indigo-600 text-white font-bold shadow-xs'
                  : 'hover:bg-slate-800 hover:text-white text-slate-300'
              }`}
              title="Chế độ nền sáng thanh lịch, rõ ràng đường sá & địa danh"
            >
              <Sun className="w-3 h-3 text-amber-500" /> Chế độ Sáng
            </button>
            <button
              onClick={() => setMapStyle('SATELLITE')}
              className={`px-2.5 py-1 rounded-lg transition flex items-center gap-1 cursor-pointer ${
                mapStyle === 'SATELLITE'
                  ? 'bg-indigo-600 text-white font-bold shadow-xs'
                  : 'hover:bg-slate-800 hover:text-white text-slate-300'
              }`}
              title="Ảnh chụp vệ tinh địa hình mặt đất trực quan"
            >
              <Satellite className="w-3 h-3 text-sky-400" /> Vệ Tinh
            </button>
          </div>
        ) : (
          /* 3D Landmarks Quick Switcher in 3D mode */
          <div className="pointer-events-auto flex items-center gap-1 p-1 rounded-xl border border-cyan-500/40 bg-[#060e1e]/95 backdrop-blur-md shadow-xl text-[10px] font-semibold text-slate-300 overflow-x-auto max-w-[550px] no-scrollbar">
            <span className="text-[9px] font-mono text-cyan-400 uppercase px-1.5 shrink-0 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
              Điểm quan trắc:
            </span>
            {DIGITAL_TWIN_LANDMARKS.map((lm) => (
              <button
                key={lm.id}
                onClick={() => {
                  setActiveHoloCard(lm);
                }}
                className={`px-2 py-0.5 rounded transition shrink-0 cursor-pointer ${
                  activeHoloCard?.id === lm.id
                    ? 'bg-cyan-500/30 text-cyan-200 border border-cyan-400 font-bold'
                    : 'hover:bg-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {lm.name.split('&')[0].trim()}
              </button>
            ))}
          </div>
        )}

        {/* Right: Map Action Controls (Zoom In, Zoom Out, Reset, Fullscreen) */}
        <div
          className={`pointer-events-auto flex items-center gap-1 p-1 rounded-xl border backdrop-blur-md shadow-md transition-colors duration-200 ${
            isLight && perspective === '2D'
              ? 'bg-white/95 border-slate-200/90 text-slate-700'
              : 'bg-[#060e1e]/90 border-slate-700/80 text-slate-300 shadow-xl'
          }`}
        >
          <button
            onClick={() => {
              if (perspective === '3D') {
                setPerspectiveMode('2D');
              }
              mapInstanceRef.current?.zoomIn();
            }}
            className="p-1.5 rounded-lg transition cursor-pointer hover:bg-slate-800 hover:text-white"
            title="Phóng to (+)"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => {
              if (perspective === '3D') {
                setPerspectiveMode('2D');
              }
              mapInstanceRef.current?.zoomOut();
            }}
            className="p-1.5 rounded-lg transition cursor-pointer hover:bg-slate-800 hover:text-white"
            title="Thu nhỏ (-)"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => {
              handleFlyTo('ALL', 15.8, 107.5, 6);
              setActiveHoloCard(DIGITAL_TWIN_LANDMARKS[0]);
            }}
            className="p-1.5 rounded-lg transition cursor-pointer hover:bg-slate-800 hover:text-white"
            title="Đặt lại toàn cảnh Việt Nam"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <div className="w-[1px] h-4 my-auto mx-0.5 bg-slate-700/80" />
          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className={`px-2.5 py-1 rounded-lg transition flex items-center gap-1.5 text-[10px] font-semibold cursor-pointer ${
              isFullscreen
                ? 'bg-rose-600 text-white font-bold shadow-xs'
                : 'hover:bg-slate-800 hover:text-white'
            }`}
            title={isFullscreen ? 'Thu nhỏ cửa sổ' : 'Phóng to toàn màn hình'}
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="w-3 h-3" /> Thu nhỏ
              </>
            ) : (
              <>
                <Maximize2 className="w-3 h-3" /> Toàn màn hình
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
