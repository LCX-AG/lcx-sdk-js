# Changelog

All notable changes to this project will be documented in this file.

## [1.0.1] - 2026-07-03
### Security
- **Fixed a cleartext secret-key leak on market-data calls (HackenProof LCX-333).**
  Versions ≤ 1.0.0 initialised the shared axios instance with the raw
  `SECRET-KEY` as the default `x-access-sign` header. Authenticated methods
  override it with a per-request HMAC, but the public market-data methods
  (`orderBookDetailsGet`, `marketKlineDetailsGet`, `marketTradesGet`,
  `marketPairsGet`, `marketPairDetailsGet`, `marketTickersGet`,
  `marketTickerGet`) inherited the default — transmitting the raw secret on
  every call. The default headers now carry no credentials, market-data
  methods explicitly strip auth headers, and regression tests assert no
  secret ever appears on the wire.
- **Action required if you used any earlier version:** upgrade to 1.0.1 and
  rotate your API key pair — your secret may be present in intermediary
  logs (yours and ours).

## [1.0.0] - 2024-11-18
### Initial Release
- Initial release of LCX SDK with basic REST API & WebSocket integration
