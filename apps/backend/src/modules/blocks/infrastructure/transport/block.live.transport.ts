import type { IncomingMessage, Server } from 'node:http';
import type { Duplex } from 'node:stream';
import { type RawData, type WebSocket, WebSocketServer } from 'ws';
import { readPathWithoutQuery } from '../../../../common/utils/request-path.utils';
import {
  BLOCK_LIVE_CLOSE_CODE,
  BLOCK_LIVE_MAX_BUFFERED_BYTES,
  BLOCK_LIVE_MAX_REQUEST_MESSAGE_BYTES,
  BLOCK_LIVE_PATH,
  BLOCK_LIVE_SOCKET_OPEN_STATE,
} from '../../constants/block.live.constants';
import type {
  BlockLiveConnectionOpener,
  BlockLiveRawSocketMessage,
  BlockLiveSocket,
  BlockLiveWritableSocket,
} from '../../types/block.live.types';

const readMessageBytes = (message: BlockLiveRawSocketMessage): Buffer => {
  if (Array.isArray(message)) return Buffer.concat(message);
  return message instanceof ArrayBuffer ? Buffer.from(message) : message;
};

/**
 * A send after the socket started closing is dropped, not thrown. A client that lets the frames pile up unread is
 * closed, so one slow reader cannot make the server hold everything that is published meanwhile.
 */
export const toLiveSocket = (socket: BlockLiveWritableSocket): BlockLiveSocket => ({
  close: (code, reason) => {
    socket.close(code, reason);
  },
  send: (text) => {
    if (socket.readyState !== BLOCK_LIVE_SOCKET_OPEN_STATE) return;
    if (socket.bufferedAmount > BLOCK_LIVE_MAX_BUFFERED_BYTES) {
      socket.close(BLOCK_LIVE_CLOSE_CODE.policyViolation, 'slow-consumer');
      return;
    }
    socket.send(text);
  },
});

const createLiveHandler =
  (openConnection: BlockLiveConnectionOpener) =>
  (socket: WebSocket): void => {
    const handler = openConnection(toLiveSocket(socket));
    socket.on('message', (message: RawData, isBinary: boolean) => {
      if (isBinary) {
        socket.close(BLOCK_LIVE_CLOSE_CODE.policyViolation, 'binary-frames-not-supported');
        return;
      }
      // `ws` refuses anything over the request limit before it gets here; the service applies the small limit to
      // every message that is not a request.
      void handler.handleMessage(readMessageBytes(message).toString('utf8'));
    });
    // An oversized frame ends as an error event followed by the close with 1009, and an error nobody listens to throws.
    socket.on('error', () => undefined);
    socket.on('close', () => {
      handler.handleClose();
    });
  };

/** Takes over the upgrade of the live path only; any other upgrade is refused. Returns what stops it at shutdown. */
export const registerBlockLiveTransport = (server: Server, openConnection: BlockLiveConnectionOpener): (() => void) => {
  const sockets = new WebSocketServer({ maxPayload: BLOCK_LIVE_MAX_REQUEST_MESSAGE_BYTES, noServer: true });
  const handleConnection = createLiveHandler(openConnection);
  const handleUpgrade = (request: IncomingMessage, socket: Duplex, head: Buffer): void => {
    if (readPathWithoutQuery(request.url) !== BLOCK_LIVE_PATH) {
      socket.destroy();
      return;
    }
    sockets.handleUpgrade(request, socket, head, handleConnection);
  };
  server.on('upgrade', handleUpgrade);
  return () => {
    server.off('upgrade', handleUpgrade);
    sockets.close();
  };
};
