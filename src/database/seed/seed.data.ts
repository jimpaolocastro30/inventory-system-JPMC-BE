export const SEED_PASSWORD = 'Password123!';

export const SEED_USERS = {
  admin: {
    fullName: 'System Admin',
    email: 'admin@sims.local',
    password: SEED_PASSWORD,
    role: 'ADMIN',
  },
  personnel: {
    fullName: 'Jane Personnel',
    email: 'personnel@sims.local',
    password: SEED_PASSWORD,
    role: 'PERSONNEL',
  },
  manager: {
    fullName: 'Mike Warehouse',
    email: 'manager@sims.local',
    password: SEED_PASSWORD,
    role: 'WAREHOUSE_MANAGER',
  },
  auditor: {
    fullName: 'Alex Auditor',
    email: 'auditor@sims.local',
    password: SEED_PASSWORD,
    role: 'AUDITOR',
  },
} as const;

export const SEED_WAREHOUSES = [
  { name: 'Main Distribution Center', location: 'New York, NY' },
  { name: 'West Coast Hub', location: 'Los Angeles, CA' },
  { name: 'Midwest Storage', location: 'Chicago, IL' },
] as const;

export const SEED_SUPPLIERS = [
  {
    name: 'TechSupply Co.',
    email: 'orders@techsupply.local',
    phone: '+1-555-0100',
    address: '100 Industrial Blvd, Austin, TX',
  },
  {
    name: 'Office Essentials Ltd.',
    email: 'sales@officeessentials.local',
    phone: '+1-555-0200',
    address: '250 Commerce St, Seattle, WA',
  },
  {
    name: 'Global Parts Inc.',
    email: 'contact@globalparts.local',
    phone: '+1-555-0300',
    address: '75 Harbor Rd, Miami, FL',
  },
] as const;

export const SEED_CATEGORIES = [
  { name: 'Electronics', description: 'Electronic devices and accessories' },
  { name: 'Office Supplies', description: 'General office consumables' },
  { name: 'Furniture', description: 'Desks, chairs, and fixtures' },
  { name: 'Packaging', description: 'Boxes, labels, and shipping materials' },
] as const;

export const SEED_INVENTORY = [
  {
    sku: 'INV-10001',
    name: 'Wireless Mouse',
    category: 'Electronics',
    supplier: 'orders@techsupply.local',
    warehouse: 'Main Distribution Center',
    quantity: 120,
    reorderLevel: 20,
    barcode: '1234567890123',
  },
  {
    sku: 'INV-10002',
    name: 'Mechanical Keyboard',
    category: 'Electronics',
    supplier: 'orders@techsupply.local',
    warehouse: 'Main Distribution Center',
    quantity: 45,
    reorderLevel: 15,
    barcode: '1234567890124',
  },
  {
    sku: 'INV-10003',
    name: 'A4 Copy Paper (500 sheets)',
    category: 'Office Supplies',
    supplier: 'sales@officeessentials.local',
    warehouse: 'West Coast Hub',
    quantity: 8,
    reorderLevel: 25,
    barcode: '1234567890125',
  },
  {
    sku: 'INV-10004',
    name: 'Ergonomic Office Chair',
    category: 'Furniture',
    supplier: 'contact@globalparts.local',
    warehouse: 'Midwest Storage',
    quantity: 30,
    reorderLevel: 5,
    barcode: '1234567890126',
  },
  {
    sku: 'INV-10005',
    name: 'Shipping Box (Medium)',
    category: 'Packaging',
    supplier: 'sales@officeessentials.local',
    warehouse: 'West Coast Hub',
    quantity: 200,
    reorderLevel: 50,
    barcode: '1234567890127',
  },
] as const;
