declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    BUCKET?: R2Bucket;
    PHARMACY_IMPORT_KEY?: string;
  }
}
