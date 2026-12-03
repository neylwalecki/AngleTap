// Extension-origin IndexedDB keeps credentials separate from preferences shared with the post UI.
async function profileKey(newKey) {
  const write = newKey !== undefined;
  const db = await new Promise((resolve, reject) => {
    const open = indexedDB.open("angletap-connection", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("credentials");
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error);
  });
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction("credentials", write ? "readwrite" : "readonly");
      const store = tx.objectStore("credentials");
      const request = write ? store.put(newKey, "openai") : store.get("openai");
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

async function saveKey(value) {
  if (typeof value !== "string" || !/^sk-[!-~]{9,509}$/.test(value) || value.trim() !== value) {
    return { error: "keyFormat" };
  }
  await profileKey(value);
  return { ready: true };
}
