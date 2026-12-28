// The CMS refreshes one complete public snapshot for all visitors.
window.MDKGitHub = (() => {
  const key = "makitdev:github:v1";
  let pending;
  let syncedAt;

  function valid(data) {
    return Number.isFinite(Date.parse(data?.syncedAt)) &&
      Array.isArray(data.repos) && data.repos.length > 0 &&
      data.repos.every(r => r?.name && r.url === "https://github.com/makitdev/" + r.name) &&
      Array.isArray(data.contributors) && data.contributors.length > 0 &&
      data.contributors.every(c => c?.login && c.url === "https://github.com/" + encodeURIComponent(c.login) &&
        Number.isSafeInteger(c.contributions) && c.contributions > 0);
  }

  async function load(url, timeout) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) return null;
      const result = await response.json();
      const data = result.data || result;
      return valid(data) ? data : null;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  async function read() {
    let saved;
    try {
      const value = JSON.parse(localStorage.getItem(key));
      if (valid(value)) saved = value;
    } catch { /* Storage may be disabled. */ }

    const fresh = await load("/api/github", saved ? 2500 : 6000);
    let data = saved;
    if (fresh && (!saved || Date.parse(fresh.syncedAt) >= Date.parse(saved.syncedAt))) {
      data = fresh;
      try { localStorage.setItem(key, JSON.stringify(data)); } catch { /* Use memory. */ }
    }
    // A first visit during a CMS outage can still show the last deployment's snapshot.
    if (!data) data = await load("/assets/data/github-snapshot.json", 4000);
    if (!data) throw new Error("GitHub snapshot unavailable");
    syncedAt = data.syncedAt;
    return data;
  }

  function snapshot() {
    if (!pending) pending = read();
    return pending;
  }

  return {
    org: "makitdev",
    get syncedAt() { return syncedAt; },
    fetchRepos: async () => (await snapshot()).repos,
    fetchContributors: async () => (await snapshot()).contributors,
  };
})();
