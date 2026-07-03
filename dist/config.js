"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Configuration = void 0;
const axios_1 = __importDefault(require("axios"));
class Configuration {
    constructor(options) {
        var _a, _b;
        this.apiKey = (_a = options.baseOptions) === null || _a === void 0 ? void 0 : _a.headers['API-KEY'];
        this.secretKey = (_b = options.baseOptions) === null || _b === void 0 ? void 0 : _b.headers['SECRET-KEY'];
        // SECURITY (LCX-333): the shared instance must stay credential-free.
        // x-access-sign carries a per-request Base64 HMAC-SHA256 computed by
        // each authenticated method — never the raw secret. Public market-data
        // endpoints use this instance as-is, and axios MERGES per-request
        // headers with instance defaults, so any credential placed here would
        // be emitted in cleartext on every public call.
        this.axiosInstance = axios_1.default.create({
            headers: {
                'Content-Type': 'application/json',
            },
        });
    }
}
exports.Configuration = Configuration;
