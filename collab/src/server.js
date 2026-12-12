import http from "node:http";
import { Server } from "@hocuspocus/server";
import { Database } from "@hocuspocus/extension-database";
import jwt from "jsonwebtoken";
import { authorizeDocument, fetchCollabState, storeCollabState } from "./api.js";
import { config } from "./config.js";
import { encodeStateFromTiptapJson, tiptapJsonFromYDoc } from "./seed.js";

/**
 * Live socket instances keyed by document → socketId.
 * onConnect's `connection` is only ConnectionConfiguration — use `connected`
 * hook's `connectionInstance` for revoke/close.
 * @type {Map<string, Map<string, { connection: import("@hocuspocus/server").Connection, context: any }>>}
 */
const connectionsByDoc = new Map();

function trackConnection(documentName, socketId, connection, context) {
  if (!connectionsByDoc.has(documentName)) connectionsByDoc.set(documentName, new Map());
  connectionsByDoc.get(documentName).set(socketId, { connection, context });
}

function untrackConnection(documentName, socketId) {
  const map = connectionsByDoc.get(documentName);
  if (!map) return;
  map.delete(socketId);
  if (map.size === 0) connectionsByDoc.delete(documentName);
}

export function disconnectUser(documentId, userId) {
  const map = connectionsByDoc.get(documentId);
  if (!map) return 0;
  let n = 0;
  for (const [socketId, entry] of [...map.entries()]) {
    const ctx = entry.context || {};
    if (String(ctx.userId) === String(userId)) {
      try {
        // Hocuspocus Connection.close() may defer ws teardown until no docs remain;
        // force the underlying socket closed so clients observe access_revoked.
        entry.connection.close({ code: 4403, reason: "access_revoked" });
        const ws = entry.connection.webSocket;
        if (ws && ws.readyState === 1 /* OPEN */) {
          ws.close(4403, "access_revoked");
        }
      } catch {
        /* ignore */
      }
      map.delete(socketId);
      n += 1;
    }
  }
  if (map.size === 0) connectionsByDoc.delete(documentId);
  return n;
}

const adminPort = config.port + 1; // 1235 by default

const adminServer = http.createServer(async (req, res) => {
  const url = req.url || "";
  if (req.method === "GET" && url.startsWith("/health")) {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ status: "ok", service: "papertrail-collab-admin" }));
    return;
  }

  if (req.method === "POST" && url.startsWith("/admin/disconnect")) {
    const secret = req.headers["x-internal-secret"];
    if (secret !== config.internalSecret) {
      res.writeHead(401, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ detail: "Unauthorized" }));
      return;
    }
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    try {
      const { document_id, user_id } = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
      const n = disconnectUser(document_id, user_id);
      console.info(JSON.stringify({ event: "force_disconnect", document_id, user_id, count: n }));
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ disconnected: n }));
    } catch (err) {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ detail: String(err) }));
    }
    return;
  }

  res.writeHead(404);
  res.end();
});

// Bind admin to loopback only — revoke/health must not be reachable on LAN without tunnel.
adminServer.listen(adminPort, "127.0.0.1", () => {
  console.info(`Papertrail collab admin on 127.0.0.1:${adminPort}`);
});

const hocuspocus = Server.configure({
  name: "papertrail-collab",
  port: config.port,
  debounce: 3000,
  maxDebounce: 10000,
  quiet: true,

  async onAuthenticate({ token, documentName, connection }) {
    if (!token) throw new Error("Missing token");
    let payload;
    try {
      payload = jwt.verify(token, config.jwtSecret);
    } catch {
      throw new Error("Invalid or expired token");
    }
    if (!payload?.sub) throw new Error("Invalid token subject");

    const auth = await authorizeDocument(token, documentName);
    // Enforce permissions server-side — never trust client editable props.
    connection.readOnly = !auth.can_edit;
    return {
      userId: auth.user_id,
      displayName: auth.display_name,
      email: auth.email,
      role: auth.role,
      canEdit: auth.can_edit,
      color: auth.color,
      token,
    };
  },

  async connected({ documentName, context, connectionInstance, socketId, connection }) {
    connection.readOnly = !context?.canEdit;
    connectionInstance.readOnly = !context?.canEdit;
    trackConnection(documentName, socketId, connectionInstance, context);
    console.info(
      JSON.stringify({
        event: "connect",
        documentId: documentName,
        userId: context?.userId,
        role: context?.role,
        socketId,
      }),
    );
  },

  async onDisconnect({ documentName, context, socketId }) {
    untrackConnection(documentName, socketId);
    console.info(
      JSON.stringify({
        event: "disconnect",
        documentId: documentName,
        userId: context?.userId,
        socketId,
      }),
    );
  },

  extensions: [
    new Database({
      fetch: async ({ documentName }) => {
        const data = await fetchCollabState(documentName);
        if (data.state_b64) {
          return Buffer.from(data.state_b64, "base64");
        }
        // First open: seed once from legacy Tiptap JSON. if_absent avoids
        // duplicate paragraph content when two clients race the initial load.
        const seeded = encodeStateFromTiptapJson(data.content);
        const stored = await storeCollabState(
          documentName,
          Buffer.from(seeded).toString("base64"),
          data.content,
          { ifAbsent: true },
        );
        if (stored.state_b64) {
          return Buffer.from(stored.state_b64, "base64");
        }
        return Buffer.from(seeded);
      },
      store: async ({ documentName, state, document }) => {
        const content = tiptapJsonFromYDoc(document);
        await storeCollabState(documentName, Buffer.from(state).toString("base64"), content);
      },
    }),
  ],
});

setInterval(async () => {
  for (const [documentId, map] of connectionsByDoc.entries()) {
    for (const [socketId, entry] of [...map.entries()]) {
      const ctx = entry.context || {};
      if (!ctx.token) continue;
      try {
        const auth = await authorizeDocument(ctx.token, documentId);
        ctx.role = auth.role;
        ctx.canEdit = auth.can_edit;
        entry.connection.readOnly = !auth.can_edit;
      } catch {
        try {
          entry.connection.close({ code: 4403, reason: "access_revoked" });
        } catch {
          /* ignore */
        }
        map.delete(socketId);
      }
    }
    if (map.size === 0) connectionsByDoc.delete(documentId);
  }
}, config.revalidateMs).unref?.();

hocuspocus.listen();
console.info(`Papertrail collab websocket on :${config.port}`);
