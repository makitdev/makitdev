(() => {
  const section = document.querySelector("#themes");
  const grid = section.querySelector(".theme-grid");

  function element(tag, text, className) {
    const node = document.createElement(tag);
    node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function card(theme, copy) {
    const article = document.createElement("article");
    if (/^https:\/\//i.test(theme.imageUrl)) {
      const image = document.createElement("img");
      image.alt = theme.name + " preview";
      image.loading = "lazy";
      image.onerror = () => image.remove();
      image.src = theme.imageUrl;
      article.append(image);
    }
    if (theme.featured) article.append(element("span", "Featured", "eyebrow eyebrow--plain"));
    article.append(element("h4", theme.name, "heading-4"));
    if (theme.description) article.append(element("p", theme.description, "body-3"));
    if (theme.technologies?.length) {
      article.append(element("p", theme.technologies.join(" · "), "caption-5"));
    }
    const links = document.createElement("div");
    for (const [label, url] of [[copy.demoLabel || "Live demo", theme.demoUrl], [copy.codeLabel || "GitHub", theme.repoUrl]]) {
      if (!/^https:\/\//i.test(url)) continue;
      const link = element("a", label, "text-link");
      link.href = url;
      link.setAttribute("aria-label", label + " for " + theme.name);
      links.append(link);
    }
    if (links.childElementCount) article.append(links);
    return article;
  }

  fetch("/api/themes")
    .then(response => {
      if (!response.ok) throw new Error("Theme feed unavailable");
      return response.json();
    })
    .then(async ({ data }) => {
      const copy = await window.MDKHomepage || {};
      if (!Array.isArray(data)) return;
      grid.append(...data.filter(theme => theme.published === true).map(theme => card(theme, copy)));
      section.hidden = !grid.childElementCount;
    })
    .catch(error => console.warn("Unable to load MakitDev themes", error));
})();
