export type NodeId = `${string}:${string}`;
export type Node = {
  id: NodeId;
  name: string;
  type: string;
  children?: Node[];
};
export type NamedNode = {
  name: undefined | string;
  subFolder?: string;
  content: Node;
};
export type Page = Node & {
  type: "CANVAS";
  children: Node[];
};
export type ResourceExport = {
  err: null;
  /**
   * Mapping of node ID to AWs links
   */
  images: Record<NodeId, string>;
};

export function getToken(): string {
  const TOKEN = Deno.env.get("FIGMA_TOKEN");
  if (!TOKEN) {
    throw new Error("FIGMA_TOKEN is not set. Create a .env file and add it.");
  }
  return TOKEN;
}
export const projectId = "Nsa02afoTAtysNzKtL0L9o";
