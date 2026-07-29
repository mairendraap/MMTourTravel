export interface CatalogItem {
  id: string;
  category: string;
  name: string;
  pricePerDay: number;
  stock: number;
}

export const MOCK_CATALOG: CatalogItem[] = [
  { id: 'CAM-001', category: 'Kamera', name: 'Sony A7III', pricePerDay: 300000, stock: 2 },
  { id: 'CAM-002', category: 'Kamera', name: 'Sony A7SIII', pricePerDay: 500000, stock: 1 },
  { id: 'CAM-003', category: 'Kamera', name: 'Canon EOS R5', pricePerDay: 600000, stock: 1 },
  { id: 'LEN-001', category: 'Lensa', name: 'Sony 24-70mm f/2.8 GM', pricePerDay: 200000, stock: 2 },
  { id: 'LEN-002', category: 'Lensa', name: 'Sony 35mm f/1.4 GM', pricePerDay: 150000, stock: 1 },
  { id: 'ACC-001', category: 'Aksesoris', name: 'DJI RS3 Pro Gimbal', pricePerDay: 250000, stock: 2 },
  { id: 'ACC-002', category: 'Aksesoris', name: 'Lighting Godox SL60W', pricePerDay: 100000, stock: 4 },
];
