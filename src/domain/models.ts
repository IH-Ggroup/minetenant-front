export type UserRole = 'buyer' | 'seller';

export type ProductCategory =
  'fashion' | 'interior' | 'hobby' | 'accessory' | 'tool';

export type ProductTheme =
  'ocean' | 'forest' | 'amethyst' | 'sunset' | 'sand' | 'moss';

export type ProductStatus = 'available' | 'sold';

export interface SessionUser {
  id: string;
  username: string;
  displayName: string;
  role: UserRole;
  roleLabel: string;
  avatarInitial: string;
  storeId: string | null;
}

export interface Product {
  id: string;
  storeId: string;
  sellerId: string;
  name: string;
  description: string;
  price: number;
  status: ProductStatus;
  category: ProductCategory;
  theme: ProductTheme;
  emoji: string;
  createdAt: string | null;
}

export interface Store {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  level: number;
  points: number;
  syncStatus: 'connected' | 'syncing' | 'offline';
}

export type PurchaseSource = 'web' | 'minecraft';

export interface Transaction {
  id: string;
  productId: string;
  buyerId: string;
  sellerId: string;
  source: PurchaseSource;
  amount: number;
  status: 'paid' | 'shipping' | 'complete';
  createdAt: string;
}

export interface ListingDraft {
  name: string;
  description: string;
  price: number;
  category: ProductCategory;
  theme: ProductTheme;
  emoji: string;
}

export interface CreateProductInput {
  requestId: string;
  name: string;
  description: string;
  price: number;
  category: ProductCategory;
  theme: ProductTheme;
  emoji: string;
}

export interface DemoSnapshot {
  schemaVersion: 1;
  currentUserId: string;
  products: Product[];
  stores: Store[];
  transactions: Transaction[];
  listingDraft: CreateProductInput | null;
}

export interface PurchaseResult {
  ok: boolean;
  error?: string;
  transactionId?: string;
}

export interface StoreDashboardStats {
  productCount: number;
  availableProductCount: number;
  soldOutProductCount: number;
  totalStock: number;
  salesCount: number;
  salesAmount: number;
  webSalesCount: number;
  minecraftSalesCount: number;
  nextLevelPoints: number;
  levelProgressPercent: number;
}

export interface StoreDashboard {
  store: Store;
  products: Product[];
  stats: StoreDashboardStats;
  recentTransactions: Transaction[];
}

export interface StoreGrowth {
  storeId: string;
  level: number;
  points: number;
  nextLevelPoints: number;
  levelProgressPercent: number;
  maxLevel: number;
  isMaxLevel: boolean;
}

export type BuildJobKind = 'initial_build' | 'level_upgrade';

export type BuildJobStatus = 'waiting' | 'processing' | 'completed' | 'failed';

export type BuildJobFailureCode =
  | 'TEMPLATE_NOT_AVAILABLE'
  | 'PLOT_NOT_REGISTERED'
  | 'PLOT_NOT_READY'
  | 'WORLD_APPLY_FAILED'
  | 'SERVER_STATE_CONFLICT'
  | 'LEASE_RETRY_EXHAUSTED';

export interface BuildJobView {
  id: string;
  kind: BuildJobKind;
  targetLevel: number;
  templateName: string;
  status: BuildJobStatus;
  failureCode: BuildJobFailureCode | null;
  createdAt: string;
  updatedAt: string;
}

export interface BuildJobOverview {
  storeLevel: number;
  builtLevel: number;
  nextBuildableLevel: number | null;
  canRequestBuild: boolean;
  job: BuildJobView | null;
}

export interface MinecraftLinkCodeIssued {
  codeId: string;
  code: string;
  status: 'pending';
  expiresAt: string;
}

export interface MinecraftLinkCodeStatus {
  codeId: string;
  status: 'pending' | 'linked' | 'expired';
  expiresAt: string;
}
