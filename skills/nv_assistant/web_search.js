#!/usr/bin/env node

const query = process.argv.slice(2).join(" ").trim();

if (!query) {
  console.error("Missing search query");
  process.exit(1);
}

async function searchBrave() {
  const apiKey = process.env.BRAVE_SEARCH_API_KEY;
  if (!apiKey) return null;

  const url = new URL("https://api.search.brave.com/res/v1/web/search");
  url.searchParams.set("q", query);
  url.searchParams.set("count", "5");
  url.searchParams.set("country", "VN");
  url.searchParams.set("search_lang", "vi");

  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      "X-Subscription-Token": apiKey,
    },
  });
  if (!response.ok) {
    throw new Error(`Brave search failed: ${response.status}`);
  }
  const body = await response.json();
  return {
    provider: "brave",
    query,
    results: (body?.web?.results || []).slice(0, 5).map((item) => ({
      title: item.title || "",
      url: item.url || "",
      snippet: item.description || "",
    })),
  };
}

async function searchTavily() {
  const apiKey = process.env.TAVILY_API_KEY;
  if (!apiKey) return null;

  const response = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      query,
      search_depth: "basic",
      max_results: 5,
      include_answer: true,
    }),
  });
  if (!response.ok) {
    throw new Error(`Tavily search failed: ${response.status}`);
  }
  const body = await response.json();
  return {
    provider: "tavily",
    query,
    answer: body?.answer || "",
    results: (body?.results || []).slice(0, 5).map((item) => ({
      title: item.title || "",
      url: item.url || "",
      snippet: item.content || "",
    })),
  };
}

async function searchDuckDuckGoInstant() {
  const url = new URL("https://api.duckduckgo.com/");
  url.searchParams.set("q", query);
  url.searchParams.set("format", "json");
  url.searchParams.set("no_html", "1");
  url.searchParams.set("skip_disambig", "1");

  const response = await fetch(url, { headers: { Accept: "application/json" } });
  if (!response.ok) {
    throw new Error(`DuckDuckGo search failed: ${response.status}`);
  }
  const body = await response.json();
  const related = Array.isArray(body?.RelatedTopics) ? body.RelatedTopics : [];
  return {
    provider: "duckduckgo_instant",
    query,
    answer: body?.AbstractText || "",
    results: related
      .flatMap((item) => (Array.isArray(item.Topics) ? item.Topics : [item]))
      .slice(0, 5)
      .map((item) => ({
        title: item.Text || "",
        url: item.FirstURL || "",
        snippet: item.Text || "",
      })),
  };
}

async function main() {
  const result = (await searchBrave()) || (await searchTavily()) || (await searchDuckDuckGoInstant());
  console.log(JSON.stringify(result, null, 2));
}

main().catch((error) => {
  console.error(error.message || error);
  process.exitCode = 1;
});
