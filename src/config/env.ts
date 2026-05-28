import { config as loadDotenv } from 'dotenv';
import { resolve } from 'node:path';

const envFilePath = resolve(process.cwd(), '.env');
const result = loadDotenv({ path: envFilePath, quiet: true });

if (result.error) {
  throw new Error(`Failed to load environment variables from ${envFilePath}`);
}

function readRequiredValue(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

function readPort(name: string): number {
  const value = Number.parseInt(readRequiredValue(name), 10);

  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`Environment variable ${name} must be a positive integer`);
  }

  return value;
}

export interface AppEnvironment {
  host: string;
  port: number;
}

export const environment: AppEnvironment = Object.freeze({
  host: readRequiredValue('HOST'),
  port: readPort('PORT')
});
