import { playerTokenPatch } from './crypt';

const originalFetch = globalThis.fetch;
const qualityToFormat = {
  standard: 'MP3_128',
  high: 'MP3_320',
  lossless: 'FLAC',
};

globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  if (String(input).startsWith('https://www.deezer.com/ajax/gw-light.php?method=deezer.adConfig')) {
    return new Response();
  }

  if (String(input) === 'https://media.deezer.com/v1/get_url') {
    const dzPlayer = (window as any).dzPlayer;
    const track = dzPlayer.getCurrentSong();
    const trackId = parseInt(track.SNG_ID);
    const quality = dzPlayer.control.getAudioQuality() || 'standard';
    const isSubbed = !dzPlayer.user_status.can_subscribe;
    let isQualityAvailable = dzPlayer.user_status.audio_qualities.wifi_download.includes(quality);
    // STREAM_ADS_AVAILABLE is used to check if track is restricted to premium/hifi
    if (track.RIGHTS.STREAM_ADS_AVAILABLE !== true && !isSubbed) {
      isQualityAvailable = false;
    }

    if (trackId >= 0 && !isQualityAvailable) {
      input = 'https://dzmedia.fly.dev/get_url';

      const body = {
        formats: ['FLAC', 'MP3_320', 'MP3_128', 'MP3_64', 'MP3_MISC'],
        ids: [trackId],
      };

      for (let i = 0; i < body.formats.length; i++) {
        if (body.formats[0] !== qualityToFormat[quality as keyof typeof qualityToFormat]) {
          body.formats.shift();
        } else {
          break;
        }
      }

      if (!init) init = {};
      init.body = JSON.stringify(body);
    }
  }

  // Call the original fetch function
  const response = await originalFetch(input, init);
  const json = await response.clone().json().catch(() => null);
  if (!json) return response;
  if (String(input).startsWith('https://www.deezer.com/ajax/gw-light.php?method=deezer.getUserData')) {
    if (json.results && json.results.USER) {
      // Remove upgrade prompts
      json.results.USER.ENTRYPOINTS = {};
      json.results.USER.TRY_AND_BUY.ACTIVE = '0';
      json.results.OFFER_ID = 600;

      // Disables ads
      json.results.USER.OPTIONS.ads_display = false;
      json.results.USER.OPTIONS.ads_audio = false;

      json.results.PLAYER_TOKEN = playerTokenPatch(json.results.PLAYER_TOKEN);
    }
    console.log(json);
  } else if (String(input).startsWith('https://www.deezer.com/ajax/gw-light.php?method=appcusto.getData')) {
    if (json.results && json.results.custos && json.results.events) {
      // Remove ads
      json.results.custos = {};
      json.results.events = {};
    }
  } else if (String(input).startsWith('https://www.deezer.com/ajax/gw-light.php?method=log.listen')) {
    if (json.results) {
      json.results = playerTokenPatch(json.results);
    }
  }

  const stringifiedJson = JSON.stringify(json);
  return new Response(stringifiedJson, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });
};
