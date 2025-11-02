import {
  type NodeId,
  projectId,
  getToken,
  ResourceExport,
  NamedNode,
} from "./types.ts";
import stringify from "npm:json-stable-stringify";
import fnv1a from "npm:@sindresorhus/fnv1a";

type ResourceType = "svg" | "pdf" | "png";

/**
 * Include PDF for two reasons:
 * 1. Underline color styles are not preserved in SVGs (seems like a bug)
 * 2. SVG exports don't preserve text (they get turned into "path")
 *    1. This makes them not useful for text search
 *    2. This makes them not as useful for generating diffs
 */
const preferredResourceTypes: ResourceType[] = ["pdf", "svg"];

async function toResourceUrl(ids: NodeId[], type: ResourceType) {
  if (ids.length === 0) {
    return {};
  }
  const resourceResponse = await fetch(
    `https://api.figma.com/v1/images/${projectId}?ids=${ids.join(
      ","
    )}&format=${type}`,
    {
      headers: {
        "X-Figma-Token": getToken(),
        "Content-Type": "application/json",
      },
    }
  );
  const data: ResourceExport = await resourceResponse.json();
  return data.images;
}

/**
 * Downloads an resource from an AWS URL, and saves it locally
 */
async function saveResource(
  name: string,
  url: string,
  outputDir: string,
  type: ResourceType
) {
  const response = await fetch(url);
  const blob = await response.blob();
  const buffer = await blob.arrayBuffer();
  const array = new Uint8Array(buffer);
  // make pdf folder if it doesn't exist
  await Deno.mkdir(outputDir, { recursive: true });

  await Deno.writeFile(`${outputDir}/${name.replace(":", "-")}.${type}`, array);
}

/**
 * Hash an object by stable‐stringifying it then hashing the string.
 * @param obj – anything JSON‐serializable
 * @returns hex string hash
 */
export function hashObject(obj: unknown): string {
  const str = stringify(obj)!;
  const hashValue = fnv1a(str);
  // fnv1a returns a number; convert to hex with padding if desired
  return hashValue.toString(16);
}

export async function createFilterMap(): Promise<Record<NodeId, string>> {
  try {
    const seenFile = await Deno.readTextFile("./guides/seen.txt");
    return JSON.parse(seenFile) as Record<NodeId, string>;
  } catch (_err) {
    await Deno.mkdir("./guides", { recursive: true });
    await Deno.writeTextFile("./guides/seen.txt", JSON.stringify([], null, 2));
    return {};
  }
}
export async function saveFilterMap(filterMap: Record<NodeId, string>) {
  await Deno.writeTextFile(
    "./guides/seen.txt",
    JSON.stringify(filterMap, null, 2)
  );
}
export function filterByHash(
  filter: Record<NodeId, string>,
  entries: NamedNode[]
): NamedNode[] {
  const filteredEntries: NamedNode[] = [];
  for (const entry of entries) {
    const entryHash = hashObject(entry.content);
    if (filter[entry.content.id] === entryHash) {
      continue;
    }
    filter[entry.content.id] = entryHash;
    filteredEntries.push(entry);
  }
  return filteredEntries;
}

export async function saveAll(entries: NamedNode[], outputDir: string) {
  const imgUrls: Partial<Record<ResourceType, Record<NodeId, string>>> = {};
  for (const preferredResourceType of preferredResourceTypes) {
    imgUrls[preferredResourceType] = await toResourceUrl(
      entries.map((e) => e.content.id),
      preferredResourceType
    );
  }
  for (const entry of entries) {
    for (const preferredResourceType of preferredResourceTypes) {
      const url = imgUrls[preferredResourceType]![entry.content.id];
      await saveResource(
        entry.name ?? entry.content.id,
        url,
        `./guides/${outputDir}/${entry.subFolder ? `${entry.subFolder}/` : ""}`,
        preferredResourceType
      );
    }
  }
}
