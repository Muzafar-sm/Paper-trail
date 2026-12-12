import { config } from "./config.js";

export async function authorizeDocument(token, documentId) {
  const res = await fetch(`${config.apiUrl}/api/collab/authorize/${documentId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const text = await res.text();
    const err = new Error(text || `Authorize failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

export async function fetchCollabState(documentId) {
  const res = await fetch(`${config.apiUrl}/api/internal/collab/${documentId}/state`, {
    headers: { "X-Internal-Secret": config.internalSecret },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `Fetch state failed (${res.status})`);
  }
  return res.json();
}

export async function storeCollabState(documentId, stateB64, content, { ifAbsent = false } = {}) {
  const res = await fetch(`${config.apiUrl}/api/internal/collab/${documentId}/state`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      "X-Internal-Secret": config.internalSecret,
    },
    body: JSON.stringify({
      state_b64: stateB64,
      content: content ?? null,
      if_absent: ifAbsent,
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `Store state failed (${res.status})`);
  }
  return res.json();
}
