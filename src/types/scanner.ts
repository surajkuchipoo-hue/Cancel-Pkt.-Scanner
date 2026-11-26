export type EcommercePanel =
  | 'Ajio'
  | 'Meesho'
  | 'FirstCry'
  | 'Shopify'
  | 'CRED'
  | 'Nykaa'
  | 'Myntra'
  | 'Snapdeal'
  | 'Flipkart'
  | 'Amazon'
  | 'Other';

export type CancelType =
  | 'RTO (Undelivered)'
  | 'Customer Cancelled'
  | 'Courier Cancelled'
  | 'Damaged / Issue'
  | 'Empty Box Fraud';

export type PacketCondition =
  | 'Intact / Good'
  | 'Seal Broken'
  | 'Damaged Box'
  | 'Wrong Item Received'
  | 'Empty Box';

export interface ScannedPacket {
  id: string;
  trackingNumber: string; // AWB or Barcode
  orderId?: string;
  panel: EcommercePanel;
  cancelType: CancelType;
  condition: PacketCondition;
  scannedAt: string; // ISO string
  date: string; // YYYY-MM-DD
  time: string; // HH:MM:SS
  remarks?: string;
  syncedToGoogleSheet?: boolean;
  syncError?: string;
}

export interface PanelMeta {
  id: EcommercePanel;
  name: string;
  color: string;
  bgColor: string;
  borderColor: string;
  hotkey: string;
  prefixHints: string[];
}

export interface ScanStats {
  total: number;
  todayCount: number;
  byPanel: Record<EcommercePanel, number>;
  byCancelType: Record<CancelType, number>;
  damagedCount: number;
}

export interface WebhookConfig {
  url: string;
  autoSync: boolean;
  sheetNamePrefix?: string;
  lastSyncAt?: string;
  sheetTitle?: string;
}
