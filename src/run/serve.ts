/** Serves one copy of the pages on its own port, so a test can't tell which copy it is on. */
import { readFile } from "node:fs/promises";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { TOOLS } from "../../project/data/tools.ts";
import { pageCopy, STORIES } from "../lib/stories.ts";

const app = (name: string) => new URL(`../../app/${name}`, import.meta.url);

export async function serve(copy: string, storyId: string): Promise<{ url: string; close: () => void }> {
  const pages = new Map<string, string>();
  for (const story of STORIES) {
    const source = (await readFile(app(`${story.id}.html`), "utf8")).replace("/*TOOLS*/[]", JSON.stringify(TOOLS));
    // Only the story under test is changed. The other pages stay correct.
    pages.set(`/${story.id}`, story.id === storyId ? pageCopy(source, story, copy) : source);
  }
  const css = await readFile(app("style.css"), "utf8");
  const server: Server = createServer((request, response) => {
    const path = new URL(request.url ?? "/", "http://localhost").pathname;
    const page = pages.get(path);
    if (page) response.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(page);
    else if (path === "/style.css") response.writeHead(200, { "content-type": "text/css" }).end(css);
    else response.writeHead(404, { "content-type": "text/plain" }).end("Not found");
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  return { url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, close: () => { server.closeAllConnections(); server.close(); } };
}
