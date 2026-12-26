import type { QualityOption, VideoFormat } from './movie';

export type FunnelStep = 1 | 2 | 3 | 4;

export interface FunnelSettings {
  step1Seconds: number;
  step2Seconds: number;
  step3Seconds: number;
  step4Seconds: number;
  telegramUrl?: string;
  whatsappUrl?: string;
}

export interface MovieRequest {
  id: string;
  title: string;
  year?: string;
  language?: string;
  notes?: string;
  createdAt: string;
}

export interface FunnelTokenPayload {
  movieId: string;
  movieTitle?: string;
  quality: QualityOption;
  size?: string;
  format?: VideoFormat;
  mirrorIndex?: 0 | 1;
  step: FunnelStep;
  iat: number;
  exp: number;
}

export interface FunnelStartResponse {
  token: string;
}

export interface FunnelCompleteResponse {
  downloadUrl: string;
  movieTitle: string;
  quality: QualityOption;
  mirrorLabel: string;
  hasBackupMirror: boolean;
}

export interface AdSlotConfig {
  enabled: boolean;
  scriptUrl?: string;
  imageUrl?: string;
  clickUrl?: string;
}

export interface AdConfig {
  adsEnabled?: boolean;
  popunderUrl: string;
  directLinkUrl: string;
  socialBarScriptUrl: string;
  popunderCooldownSeconds: number;
  slots?: Record<string, AdSlotConfig>;
}
