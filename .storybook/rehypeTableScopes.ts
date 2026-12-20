/**
 * Gives every header cell of a markdown table `scope="col"`, so a screen reader ties each cell to
 * its column. Markdown has no syntax for `scope`, and the tables the documentation components draw
 * set it themselves.
 */

interface HastNode {
  type: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
}

const SCOPE_ATTRIBUTE = 'scope';
const COLUMN_SCOPE = 'col';

function addColumnScope(node: HastNode, inHeader: boolean): void {
  const header = inHeader || node.tagName === 'thead';
  if (
    header &&
    node.tagName === 'th' &&
    node.properties?.[SCOPE_ATTRIBUTE] === undefined
  ) {
    node.properties = { ...node.properties, [SCOPE_ATTRIBUTE]: COLUMN_SCOPE };
  }
  for (const child of node.children ?? []) addColumnScope(child, header);
}

export default function rehypeTableScopes() {
  return (tree: HastNode): void => addColumnScope(tree, false);
}
