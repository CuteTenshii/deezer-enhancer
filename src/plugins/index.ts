import discordRpc from './discord-rpc';
import { Plugin } from '../types/plugin';

const enabledPlugins = [
  'discord-rpc',
];

const plugins: { [key: string]: Plugin } = {
  'discord-rpc': discordRpc,
};

export function loadPlugins() {
  for (const pluginName of enabledPlugins) {
    const plugin = plugins[pluginName];
    if (plugin && typeof plugin.start === 'function') {
      try {
        plugin.start();
        console.log(`Plugin ${pluginName} started successfully.`);
      } catch (error) {
        console.error(`Failed to start plugin ${pluginName}:`, error);
      }
    } else {
      console.warn(`Plugin ${pluginName} not found or has no start method.`);
    }
  }
}
