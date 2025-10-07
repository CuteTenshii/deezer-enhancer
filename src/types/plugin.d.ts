export interface Plugin {
  name: string;
  description: string;
  start: () => void | Promise<void>;
  stop: () => void | Promise<void>;
}
