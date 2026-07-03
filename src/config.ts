import axios, { AxiosInstance } from 'axios';
import { LcxEnvironments } from './enums';

interface ConfigurationOptions {
  baseOptions?: {
    headers: {
      'API-KEY': string;
      'SECRET-KEY': string;
    };
  };
}

export class Configuration {
  public axiosInstance: AxiosInstance;
  public apiKey?: string;
  public secretKey?: string;

  constructor(options: ConfigurationOptions) {
    this.apiKey = options.baseOptions?.headers['API-KEY'];
    this.secretKey = options.baseOptions?.headers['SECRET-KEY'];

    // SECURITY (LCX-333): the shared instance must stay credential-free.
    // x-access-sign carries a per-request Base64 HMAC-SHA256 computed by
    // each authenticated method — never the raw secret. Public market-data
    // endpoints use this instance as-is, and axios MERGES per-request
    // headers with instance defaults, so any credential placed here would
    // be emitted in cleartext on every public call.
    this.axiosInstance = axios.create({
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }
}
