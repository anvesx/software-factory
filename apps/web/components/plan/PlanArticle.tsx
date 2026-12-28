/** The plan's Markdown without images: every block is numbered and commented text is marked. */
'use client';
import { memo } from 'react';
import type { Components } from 'react-markdown';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { Anchor } from './usePlan';

type Node = {
  type: string;
  tagName?: string;
  value?: string;
  children?: Node[];
  properties?: object;
};

const BLOCKS = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'li', 'th', 'td', 'pre'];

const components: Components = {
  a: ({ node: _, ...props }) => <a {...props} rel="noopener noreferrer" target="_blank" />,
  table: ({ node: _, ...props }) => (
    <div className="table-x">
      <table {...props} />
    </div>
  ),
};

export const PlanArticle = memo(function PlanArticle(props: { marks: Anchor[]; text: string }) {
  return (
    <article className="md">
      <ReactMarkdown
        components={components}
        disallowedElements={['img']}
        rehypePlugins={[[anchors, props.marks]]}
        remarkPlugins={[remarkGfm]}
      >
        {props.text}
      </ReactMarkdown>
    </article>
  );
});

function anchors(marks: Anchor[]) {
  return (tree: Node) => number(tree, marks, { n: 0 });
}

function number(node: Node, marks: Anchor[], next: { n: number }) {
  if (BLOCKS.includes(node.tagName ?? '')) {
    const n = next.n++;
    node.properties = { ...node.properties, 'data-n': n };
    const own = marks.filter((mark) => mark.n === n);
    if (own.length) highlight(node, own, { at: 0 });
  }
  for (const child of node.children ?? []) number(child, marks, next);
}

function highlight(node: Node, marks: Anchor[], seen: { at: number }) {
  node.children = node.children?.flatMap((child) => {
    if (child.type === 'text') return cut(child.value ?? '', marks, seen);
    highlight(child, marks, seen);
    return [child];
  });
}

/** Splits one text where highlights start and end; offsets count the block's shown characters. */
function cut(value: string, marks: Anchor[], seen: { at: number }): Node[] {
  const from = seen.at;
  seen.at += value.length;
  const inside = marks.flatMap((m) => [m.start, m.end]).filter((c) => c > from && c < seen.at);
  const cuts = [...new Set([from, ...inside, seen.at])].sort((a, b) => a - b);
  return cuts.slice(1).map((end, i) => {
    const start = cuts[i] ?? from;
    const text = { type: 'text', value: value.slice(start - from, end - from) };
    if (!marks.some((m) => m.start <= start && m.end >= end)) return text;
    return { type: 'element', tagName: 'mark', properties: {}, children: [text] };
  });
}
