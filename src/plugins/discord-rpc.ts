import { Plugin } from '../types/plugin';

export default {
  name: 'Discord RPC',
  description: 'Enables Discord Rich Presence integration.',
  start: async () => {
    const socket = new WebSocket('ws://localhost:6464/?v=1&client_id=1425138812245508167');
    socket.onopen = () => {
      socket.send(JSON.stringify({
        cmd: 'AUTHENTICATE',
        args: { client_id: '1425138812245508167', scope: ['rpc'] },
        nonce: crypto.randomUUID(),
      }));

      const payload = {
        cmd: 'SET_ACTIVITY',
        args: {
          pid: Math.floor(Math.random() * 100000),
          activity: {
            // TODO,
          },
        },
        nonce: crypto.randomUUID(),
      };
      socket.send(JSON.stringify(payload));
    };
  },
} as Plugin;
