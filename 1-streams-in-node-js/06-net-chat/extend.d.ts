// import { Socket as NetSocket } from 'net';

declare module 'net' {
  interface Socket {
    /** a UUID we assign on connection */
    id: string;
  }
}
