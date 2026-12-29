import { RefrigerantType } from '../types/game';

export interface RefrigerantSpec {
  id: RefrigerantType;
  name: string;
  color: string;
  cylinderColor: string;
  safetyClass: string;
  normalSuctionPsi: [number, number];
  normalDischargePsi: [number, number];
  descriptionAr: string;
  descriptionEn: string;
  // [tempC, pressurePsig] accurate saturated vapor lookup points
  ptTable: Array<[number, number]>;
}

export const REFRIGERANTS: Record<RefrigerantType, RefrigerantSpec> = {
  R22: {
    id: 'R22',
    name: 'R-22',
    color: '#22c55e',
    cylinderColor: '#16a34a',
    safetyClass: 'A1',
    normalSuctionPsi: [60, 75],
    normalDischargePsi: [220, 275],
    descriptionAr: 'مبرد شائع في المكيفات القديمة والمنزلية متوسطة القدرة.',
    descriptionEn: 'Common refrigerant in older split and window AC systems.',
    ptTable: [
      [-40, 0.5], [-30, 9.2], [-20, 21.1], [-10, 36.8], [-5, 46.6],
      [0, 57.7], [5, 70.3], [10, 84.4], [15, 100.3], [20, 118.0],
      [25, 137.6], [30, 159.3], [35, 183.1], [40, 209.3], [45, 237.9],
      [50, 269.1], [55, 303.0],
    ],
  },
  R410A: {
    id: 'R410A',
    name: 'R-410A',
    color: '#ec4899',
    cylinderColor: '#db2777',
    safetyClass: 'A1',
    normalSuctionPsi: [110, 135],
    normalDischargePsi: [340, 420],
    descriptionAr: 'مبرد عالي الضغط للمكيفات المنزلية الحديثة (يُشحن سائلاً).',
    descriptionEn: 'High-pressure blend for modern split AC units (charge as liquid).',
    ptTable: [
      [-40, 11.1], [-30, 24.4], [-20, 42.6], [-10, 66.8], [-5, 81.4],
      [0, 98.1], [5, 117.1], [10, 138.6], [15, 162.8], [20, 189.9],
      [25, 220.2], [30, 253.8], [35, 291.1], [40, 332.3], [45, 377.7],
      [50, 427.6], [55, 482.5],
    ],
  },
  R32: {
    id: 'R32',
    name: 'R-32',
    color: '#38bdf8',
    cylinderColor: '#0284c7',
    safetyClass: 'A2L (قابل للاشتعال الخفيف)',
    normalSuctionPsi: [115, 140],
    normalDischargePsi: [350, 435],
    descriptionAr: 'مبرد حديث صديق للبيئة بكفاءة عالية لمكيفات الإنفرتر.',
    descriptionEn: 'Modern eco-efficient refrigerant for inverter AC units (A2L).',
    ptTable: [
      [-40, 10.9], [-30, 24.6], [-20, 43.3], [-10, 68.2], [-5, 83.2],
      [0, 100.3], [5, 119.8], [10, 141.9], [15, 166.7], [20, 194.5],
      [25, 225.5], [30, 260.0], [35, 298.3], [40, 340.6], [45, 387.4],
      [50, 439.0], [55, 495.8],
    ],
  },
  R134a: {
    id: 'R134a',
    name: 'R-134a',
    color: '#06b6d4',
    cylinderColor: '#0891b2',
    safetyClass: 'A1',
    normalSuctionPsi: [25, 40],
    normalDischargePsi: [150, 220],
    descriptionAr: 'مبرد مخصص لمكيفات السيارات والثلاجات المنزلية والتجارية.',
    descriptionEn: 'Standard refrigerant for automotive AC and household refrigerators.',
    ptTable: [
      [-40, -7.2], [-30, -2.5], [-20, 4.7], [-10, 14.6], [-5, 20.8],
      [0, 27.9], [5, 36.0], [10, 45.4], [15, 56.1], [20, 68.2],
      [25, 81.9], [30, 97.2], [35, 114.3], [40, 133.4], [45, 154.6],
      [50, 178.0], [55, 203.8],
    ],
  },
};

export function psiToBar(psi: number): number {
  return psi * 0.0689476;
}

export function barToPsi(bar: number): number {
  return bar / 0.0689476;
}

export function tempToPressurePsi(type: RefrigerantType, tempC: number): number {
  const table = REFRIGERANTS[type].ptTable;
  if (tempC <= table[0][0]) return table[0][1];
  const last = table[table.length - 1];
  if (tempC >= last[0]) return last[1];
  for (let i = 0; i < table.length - 1; i++) {
    const [t0, p0] = table[i];
    const [t1, p1] = table[i + 1];
    if (tempC >= t0 && tempC <= t1) {
      const ratio = (tempC - t0) / (t1 - t0);
      return p0 + ratio * (p1 - p0);
    }
  }
  return 0;
}

export function pressurePsiToTemp(type: RefrigerantType, psi: number): number {
  const table = REFRIGERANTS[type].ptTable;
  if (psi <= table[0][1]) return table[0][0];
  const last = table[table.length - 1];
  if (psi >= last[1]) return last[0];
  for (let i = 0; i < table.length - 1; i++) {
    const [t0, p0] = table[i];
    const [t1, p1] = table[i + 1];
    if (psi >= p0 && psi <= p1) {
      const ratio = (psi - p0) / (p1 - p0);
      return t0 + ratio * (t1 - t0);
    }
  }
  return 0;
}
