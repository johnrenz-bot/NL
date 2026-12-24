import React from 'react';

const NAME_PATTERN = /(NathLee|NATHLEE|Nathan|Nathy|Nath|Gehlee|Leelie|Lee)/giu;

function colorName(value: string, key: string): React.ReactNode {
  if (/^nathlee$/i.test(value)) {
    const split = Math.ceil(value.length / 2);
    return (
      <React.Fragment key={key}>
        <span className="nl-name-nath">{value.slice(0, split)}</span>
        <span className="nl-name-lee">{value.slice(split)}</span>
      </React.Fragment>
    );
  }
  return (
    <span key={key} className={/^(?:nathan|nathy|nath)$/i.test(value) ? 'nl-name-nath' : 'nl-name-lee'}>
      {value}
    </span>
  );
}

function formatText(value: string, key: string): React.ReactNode {
  const output: React.ReactNode[] = [];
  let cursor = 0;
  NAME_PATTERN.lastIndex = 0;
  for (const match of value.matchAll(NAME_PATTERN)) {
    const index = match.index ?? 0;
    const name = match[0];
    if ((index > 0 && /[\p{L}\p{N}_]/u.test(value[index - 1])) || /[\p{L}\p{N}_]/u.test(value[index + name.length] ?? '')) {
      continue;
    }
    if (index > cursor) output.push(value.slice(cursor, index));
    output.push(colorName(name, `${key}-${index}`));
    cursor = index + name.length;
  }
  if (!output.length) return value;
  if (cursor < value.length) output.push(value.slice(cursor));
  return <React.Fragment key={key}>{output}</React.Fragment>;
}

function formatNode(node: React.ReactNode, key: string): React.ReactNode {
  if (typeof node === 'string' || typeof node === 'number') return formatText(String(node), key);
  if (Array.isArray(node)) {
    return node.map((child, index) => (
      <React.Fragment key={`${key}-${index}`}>{formatNode(child, `${key}-${index}`)}</React.Fragment>
    ));
  }
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    if (node.props.children == null) return node;
    return React.cloneElement(node, { children: formatNode(node.props.children, `${key}-child`) });
  }
  return node;
}

/** Colors artist-name mentions in rendered editorial copy without changing its text. */
export function NathLeeNameText({ children }: { children: React.ReactNode }) {
  return <>{formatNode(children, 'name')}</>;
}
