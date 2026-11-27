export interface Env {
  HYPERDRIVE: Hyperdrive;
  PHOTOS: R2Bucket;
  ASSETS: Fetcher;
  JWT_SECRET: string;
  TEXTBEE_API_KEY?: string;
  TEXTBEE_DEVICE_ID?: string;
}
