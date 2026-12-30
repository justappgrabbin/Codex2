// Android starts the same Computer service after extracting its source assets.
import { webcrypto } from 'node:crypto';
import { installMobileEventCompatibility } from './mobile-compat.mjs';
installMobileEventCompatibility();
// Node 18 does not always expose Web Crypto globally; the existing admission
// and execution receipts use crypto.randomUUID().
if (!globalThis.crypto) Object.defineProperty(globalThis, 'crypto', {value:webcrypto, configurable:true});
process.env.SYNTHIA_DATA_DIR = process.argv[2];
process.env.SYNTHIA_PORT = '8765';
await import('./host/server.mjs');
