// Only the index loads this module. Keep static content when a feed is unavailable.
window.MDKHomepage = (() => {
  const { feed, sections } = window.MDKCMS;
  function setText(node, value) {
    if (!value) return;
    const text = [...node.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim()).at(-1);
    if (text) text.textContent = " " + value + " ";
  }

  function apply(copy) {
    document.querySelectorAll("[data-home]").forEach(node => setText(node, copy[node.dataset.home]));
    document.querySelectorAll("[data-home-link]").forEach(node => {
      const url = copy[node.dataset.homeLink];
      if (url && new URL(url, document.baseURI).protocol === "https:") node.setAttribute("href", url);
    });
    const menu = document.querySelector(".nav-toggle-label");
    menu.dataset.menu = copy.menuLabel || "Menu";
    menu.dataset.close = copy.closeLabel || "Close";
    if (menu.closest("button").getAttribute("aria-expanded") === "true") menu.textContent = menu.dataset.close;
    const counter = document.getElementById("visitor-count");
    if (copy.visitsLabel) {
      counter.dataset.label = copy.visitsLabel;
      if (counter.dataset.count) counter.textContent = counter.dataset.count + " " + copy.visitsLabel;
    }
    if (copy.siteTitle) document.title = copy.siteTitle;
    for (const [key, tags] of Object.entries({
      description: ["description"], brand: ["author", "og:site_name"],
      shareTitle: ["og:title", "twitter:title"], shareDescription: ["og:description", "twitter:description"],
      shareImageUrl: ["og:image", "twitter:image"], shareAlt: ["og:image:alt"],
    })) {
      if (copy[key]) for (const tag of tags) {
        document.querySelector('meta[name="' + tag + '"],meta[property="' + tag + '"]').content = copy[key];
      }
    }
    const schema = document.querySelector('script[type="application/ld+json"]');
    const json = JSON.parse(schema.textContent);
    const faq = json["@graph"].find(item => item["@type"] === "FAQPage");
    faq.mainEntity.forEach((item, i) => {
      item.name = copy["question" + (i + 1)] || item.name;
      item.acceptedAnswer.text = copy["answer" + (i + 1)] || item.acceptedAnswer.text;
    });
    schema.textContent = JSON.stringify(json);
    return copy;
  }

  function featured(edits) {
    if (!edits.length) return;
    const grid = document.querySelector("#work .benefit-grid");
    const originals = [...grid.children];
    const items = originals.map((node, i) => ({ node, order: i + 1 }));
    const seen = new Set();
    for (const edit of edits.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))) {
      const index = edit.slot ? Number(edit.slot) - 1 : items.length;
      if (seen.has(index)) continue;
      seen.add(index);
      const node = (originals[index] || originals[0]).cloneNode(true);
      items[index] = { node, order: edit.order || index + 1, hidden: edit.hidden };
      if (edit.hidden) continue;
      node.classList.remove("reveal");
      node.querySelector("h3").textContent = edit.name;
      node.querySelector(".benefit-kicker").textContent = edit.category || "";
      node.querySelector(".body-3").textContent = edit.description || "";
      if (edit.icon) node.querySelector(".benefit-icon use").setAttribute("href", "#i-" + edit.icon);
      const link = node.querySelector("a");
      link.href = edit.url;
      setText(link, edit.linkLabel || "View project");
      link.setAttribute("aria-label", link.textContent.trim() + " — " + edit.name);
    }
    const visible = items.filter(item => !item.hidden).sort((a, b) => a.order - b.order);
    grid.replaceChildren(...visible.map(({ node }, i) => {
      node.querySelector(".benefit-num").textContent = String(i + 1).padStart(2, "0");
      return node;
    }));
  }
  feed("featured").then(featured);
  return Promise.all([feed("homepage"), sections])
    .then(([[copy]]) => copy ? apply(copy) : {})
    .catch(error => { console.warn("Unable to load homepage", error); return {}; });
})();
