import aesjs from 'aes-js';

// Adapted from https://uhwotgit.fly.dev/uhwot/dzunlock/src/branch/master/dzunlock.user.js

const playerTokenKey = [102, 228, 95, 242, 215, 50, 122, 26, 57, 216, 206, 38, 164, 237, 200, 85];
const cipher = new aesjs.ModeOfOperation.ecb(playerTokenKey);

function str2bin(str: string) {
  return Array.from(str).map((item) => item.charCodeAt(0));
}

function bin2str(bin: string) {
  return String.fromCharCode.apply(String, bin);
}

// Decrypts a hex string with Crypto API
function decryptHex(hex: string) {
  hex = aesjs.utils.hex.toBytes(hex);
  return bin2str(cipher.decrypt(hex)).replace(/\0+$/, '');     // removes zero-padding
}

function encryptHex(str: string) {
  // zero-padding
  if (str.length % 16) {
    str += '\x00'.repeat(16 - str.length % 16);
  }

  return aesjs.utils.hex.fromBytes(cipher.encrypt(str2bin(str)));
}

export function playerTokenPatch(playerToken) {
  playerToken = JSON.parse(decryptHex(playerToken));

  // Enables 320kbps/flac quality selection
  playerToken.audio_qualities.wifi_streaming = ['low', 'standard', 'high', 'lossless'];
  // Disables previews
  playerToken.streaming = true;
  playerToken.limited = false;
  // Disables skip limit on mixes
  playerToken.radio_skips = 0;

  return encryptHex(JSON.stringify(playerToken));
}
