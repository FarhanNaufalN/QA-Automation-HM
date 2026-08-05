import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';
import { log } from './logger';

export interface ProjectConfig {
  project: string;
  baseUrl: string;
  database: string;
  username: string;
  password: string;
  customerSearch: string;
  customerName: string;
  productSearch: string;
  productName: string;
  productQty: string;
  warehouseSearch: string;
  warehouseName: string;
  directSalesWarehouseSearch: string;
  directSalesWarehouseName: string;
  journalSearch: string;
  journalName: string;
  blanketOrderPath: string;
  quotationPath: string;
  directSalesPath: string;
  timeout: number;
  headless: boolean;
}

/** Odoo / Hashmicro login URL with optional database. */
export function getLoginPath(database?: string): string {
  const db = database ?? process.env.DATABASE;
  if (db) {
    return `/web/login?db=${encodeURIComponent(db)}`;
  }
  return process.env.LOGIN_PATH ?? '/web/login';
}

const DEFAULT_PROJECT = 'teazie';
const CONFIGS_DIR = path.resolve(__dirname, '..', 'configs');

function listAvailableProjects(): string[] {
  if (!fs.existsSync(CONFIGS_DIR)) {
    return [];
  }

  return fs
    .readdirSync(CONFIGS_DIR)
    .filter((name) => name.endsWith('.env') && !name.endsWith('.env.example'))
    .map((name) => name.replace(/\.env$/, ''))
    .sort();
}

export function loadProjectEnv(): void {
  const requested = process.env.PROJECT ?? DEFAULT_PROJECT;
  let project = requested;
  let envPath = path.join(CONFIGS_DIR, `${project}.env`);

  if (!fs.existsSync(envPath)) {
    const available = listAvailableProjects();
    if (!process.env.PROJECT && available.includes(DEFAULT_PROJECT)) {
      project = DEFAULT_PROJECT;
      envPath = path.join(CONFIGS_DIR, `${project}.env`);
    } else if (!process.env.PROJECT && available.length === 1) {
      project = available[0];
      envPath = path.join(CONFIGS_DIR, `${project}.env`);
    } else {
      const hint =
        available.length > 0
          ? `Available: ${available.join(', ')}. Set PROJECT=<name> or create configs/${requested}.env.`
          : `Create configs/${requested}.env or set PROJECT to an existing config.`;
      throw new Error(`Config not found: ${envPath}. ${hint}`);
    }
  }

  dotenv.config({ path: envPath, override: true });
  process.env.PROJECT = project;

  const loaded = getConfig();
  log('Config', `project=${project} url=${loaded.baseUrl} db=${loaded.database}`);
}

export function getConfig(): ProjectConfig {
  const rawBaseUrl = process.env.BASE_URL ?? 'http://localhost:3000';
  const baseUrl = normalizeBaseUrl(rawBaseUrl);

  return {
    project: process.env.PROJECT ?? DEFAULT_PROJECT,
    baseUrl,
    database: process.env.DATABASE ?? '',
    username: process.env.USERNAME ?? '',
    password: process.env.PASSWORD ?? '',
    customerSearch: process.env.CUSTOMER_SEARCH ?? '',
    customerName: process.env.CUSTOMER_NAME ?? '',
    productSearch: process.env.PRODUCT_SEARCH ?? '',
    productName: process.env.PRODUCT_NAME ?? '',
    productQty: process.env.PRODUCT_QTY ?? '',
    warehouseSearch: process.env.WAREHOUSE_SEARCH ?? '',
    warehouseName: process.env.WAREHOUSE_NAME ?? '',
    directSalesWarehouseSearch: process.env.DIRECT_SALES_WAREHOUSE_SEARCH ?? '',
    directSalesWarehouseName:
      process.env.DIRECT_SALES_WAREHOUSE_OPTION ?? process.env.DIRECT_SALES_WAREHOUSE_NAME ?? '',
    journalSearch: process.env.JOURNAL_SEARCH ?? '',
    journalName: process.env.JOURNAL_NAME ?? '',
    blanketOrderPath: process.env.BLANKET_ORDER_PATH ?? '',
    quotationPath: process.env.QUOTATION_PATH ?? '',
    directSalesPath: process.env.DIRECT_SALES_PATH ?? '',
    timeout: Number(process.env.TIMEOUT ?? 30000),
    headless: process.env.HEADLESS !== 'false',
  };
}

function normalizeBaseUrl(raw: string): string {
  let url = raw.trim().replace(/\/web\/login\/?$/, '');
  if (!/^https?:\/\//i.test(url)) {
    url = `https://${url}`;
  }
  return url.replace(/\/$/, '');
}
