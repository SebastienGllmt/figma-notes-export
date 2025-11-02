import { getToken, NamedNode, Node, Page, projectId } from "./types.ts";

function addChildPages(children: Page[], parentIndex: number): Page[] {
  const pages: Page[] = [];
  for (let i = parentIndex + 1; i < children.length; i++) {
    const child = children[i];
    if (child.name.startsWith("----")) {
      pages.push(child);
      continue;
    }
    break;
  }
  return pages;
}
export async function getPages() {
  const pageRoot = await fetch(
    `https://api.figma.com/v1/files/${projectId}?depth=1`,
    {
      headers: {
        "X-Figma-Token": getToken(),
        "Content-Type": "application/json",
      },
    }
  );
  const data = await pageRoot.json();

  const children: Page[] = data.document.children;
  const explanationsIndex = children.findIndex(
    (child) => child.name === "💡Explanation"
  );
  if (explanationsIndex === -1) {
    throw new Error("💡Explanation not found");
  }
  const explanations = addChildPages(children, explanationsIndex);
  const theoryIndex = children.findIndex((child) => child.name === "🧠Theory");
  if (theoryIndex === -1) {
    throw new Error("🧠Theory not found");
  }
  const theory = addChildPages(children, theoryIndex);

  return { explanations, theory };
}

/**
 * Find nodes using breadth-first search
 */
function findNodeByName(nodes: Node[], name: string): Node | undefined {
  if (nodes.length === 0) {
    return undefined;
  }
  const next: Node[] = [];
  for (const node of nodes) {
    if (node.name === name) {
      return node;
    }
    if (node.children) {
      next.push(...node.children);
    }
  }
  return findNodeByName(next, name);
}
/**
 * Find nodes using breadth-first search
 * There may be many results for a single page
 * Once a node with the desired name is found, stop going down that branch
 */
function findAllNodesByName(
  nodes: Node[],
  name: string,
  result: Node[]
): Node[] {
  if (nodes.length === 0) {
    return result;
  }
  const next: Node[] = [];
  for (const node of nodes) {
    if (node.name === name) {
      result.push(node);
      continue;
    } else if (node.children) {
      next.push(...node.children);
    }
  }
  return findAllNodesByName(next, name, result);
}

function fixPageName(name: string): string {
  return name.replace("----", "").trim();
}
export async function getExplanation(page: Page): Promise<NamedNode> {
  const pageRoot = await fetch(
    `https://api.figma.com/v1/files/${projectId}?ids=${page.id}`,
    {
      headers: {
        "X-Figma-Token": getToken(),
        "Content-Type": "application/json",
      },
    }
  );
  const data = await pageRoot.json();
  const pages: Page[] = data.document.children;
  const expandedPage = pages.find((p) => p.id === page.id);
  if (!expandedPage) {
    throw new Error(`Expanded page not found for page ${page.name}`);
  }

  const content = findNodeByName(expandedPage.children, "MainContent");
  if (!content) {
    throw new Error(`MainContent not found for page ${page.name}`);
  }
  return { name: fixPageName(page.name), content };
}

export async function getTheory(page: Page): Promise<NamedNode[]> {
  const pageRoot = await fetch(
    `https://api.figma.com/v1/files/${projectId}?ids=${page.id}`,
    {
      headers: {
        "X-Figma-Token": getToken(),
        "Content-Type": "application/json",
      },
    }
  );
  const data = await pageRoot.json();
  const pages: Page[] = data.document.children;
  const expandedPage = pages.find((p) => p.id === page.id);
  if (!expandedPage) {
    throw new Error(`Expanded page not found for page ${page.name}`);
  }

  const entries = findAllNodesByName(expandedPage.children, "MainContent", []);
  if (entries.length === 0) {
    throw new Error(`MainContent not found for page ${page.name}`);
  }
  return entries.map((entry) => ({
    name: undefined,
    subFolder: fixPageName(page.name),
    content: entry,
  }));
}
