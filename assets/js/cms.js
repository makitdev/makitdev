// Published overrides are independent of GitHub availability.
window.MDKCMS = (() => {
  async function feed(collection) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const response = await fetch("/api/" + collection, { signal: controller.signal });
      if (!response.ok) return [];
      const { data } = await response.json();
      return data.filter(item => item.published === true);
    } catch {
      return [];
    } finally {
      clearTimeout(timer);
    }
  }

  const contributors = feed("contributors");
  const repositories = document.getElementById("repos") ? feed("repositories") : Promise.resolve([]);
  const sections = feed("sections").then(([copy]) => {
    if (!copy) return;
    const targets = {
      indexTitle: "#hero-index-title", repoLabel: "#repositories .section-head .eyebrow",
      repoTitle: "#repositories-title", repoIntro: "#repositories .section-head .body-3",
      peopleLabel: ".people-copy .eyebrow", peopleTitle: ".people-copy h3",
      peopleIntro: ".people-copy .body-3", peopleLink: ".people-link",
      pageTitle: "#contributors-title", pageIntro: ".page-hero-inner .body-2",
      rosterTitle: "#roster-heading",
    };
    for (const [key, selector] of Object.entries(targets)) {
      const node = document.querySelector(selector);
      if (!node || !copy[key]) continue;
      // Keep inline icons on the People label and link.
      const text = [...node.childNodes].find(child => child.nodeType === 3 && child.textContent.trim());
      if (text) text.textContent = copy[key];
    }
  });

  function overlay(original, edits, identify, hidden, apply) {
    const remaining = new Map(original.map(item => [identify(item).toLowerCase(), item]));
    const seen = new Set();
    const result = [];
    for (const edit of edits) {
      const key = identify(edit).toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      const base = remaining.get(key) || {};
      remaining.delete(key);
      if (!edit[hidden]) result.push(apply(base, edit));
    }
    return result.concat([...remaining.values()]);
  }

  function repos(original, edits, hidden) {
    return overlay(original, edits, repo => repo.name, hidden, (base, edit) => ({
      ...base,
      name: edit.name,
      fullName: "makitdev/" + (edit.displayName || edit.name),
      url: "https://github.com/makitdev/" + encodeURIComponent(edit.name),
      language: edit.language || base.language,
      license: edit.license || base.license,
      description: edit.description || base.description,
    }));
  }

  function people(original, edits, hidden) {
    return overlay(original, edits, p => p.login || p.username, hidden, (base, edit) => ({
      ...base,
      login: edit.username,
      url: "https://github.com/" + encodeURIComponent(edit.username),
      avatar: edit.avatar || base.avatar,
      name: edit.name || base.name,
      role: edit.role || base.role,
      contribution: edit.contribution || base.contribution,
    }));
  }

  return { feed, sections, contributors, repositories, repos, people };
})();
