/** Splits a file into the functions whose order the Stepdown Rule looks at. */
import type { Class, Function as FunctionNode, Node, Program, Statement } from 'oxc-parser';

/** One function, class or method: where it starts and which names it uses. A class calls steps, but is none. */
export type Unit = { name: string; start: number; isStep: boolean; uses: Set<string> };

/** One list per story: the file itself, then each class in it. */
export function storiesIn(program: Program): Unit[][] {
  const statements = program.body.map(withoutExport);
  return [statements.flatMap(unitsOf), ...statements.filter(isClass).map(methodsOf)];
}

function withoutExport(statement: Statement): Node {
  const exported = 'declaration' in statement ? statement.declaration : null;
  return exported ?? statement;
}

function unitsOf(node: Node): Unit[] {
  if (node.type === 'FunctionDeclaration' || isClass(node)) return [unit(nameOf(node), node, node)];
  if (node.type !== 'VariableDeclaration') return [];
  return node.declarations.flatMap(({ id, init }) =>
    id.type === 'Identifier' && isFunction(init) ? [unit(id.name, node, init)] : [],
  );
}

function isClass(node: Node): node is Class {
  return node.type === 'ClassDeclaration';
}

function nameOf(node: Class | FunctionNode): string {
  return node.id?.name ?? 'default';
}

function isFunction(node: Node | null): node is Node {
  return node?.type === 'ArrowFunctionExpression' || node?.type === 'FunctionExpression';
}

function unit(name: string, at: Node, body: Node): Unit {
  return { name, start: at.start, isStep: !isClass(at), uses: new Set(namesUsedIn(body)) };
}

/** Plain names, and `this.name` for methods. `other.name` and `{ name: … }` are not uses. */
function namesUsedIn(node: Node): string[] {
  if (node.type === 'Identifier') return [node.name];
  if (node.type === 'MemberExpression' && !node.computed) {
    const own = node.object.type === 'ThisExpression' ? [keyName(node.property)] : [];
    return [...own, ...namesUsedIn(node.object)];
  }
  if (node.type === 'Property' && !node.computed) return namesUsedIn(node.value);
  return childrenOf(node).flatMap(namesUsedIn);
}

function keyName(key: Node): string {
  if (key.type === 'PrivateIdentifier') return `#${key.name}`;
  return key.type === 'Identifier' ? key.name : '';
}

function childrenOf(node: Node): Node[] {
  return Object.values(node).flat().filter(isNode);
}

function isNode(value: unknown): value is Node {
  return typeof value === 'object' && value !== null && 'type' in value && !isType(value.type);
}

function isType(type: unknown): boolean {
  return String(type).startsWith('TSType');
}

function methodsOf(node: Class): Unit[] {
  return node.body.body.flatMap((member) =>
    member.type === 'MethodDefinition' ? [unit(keyName(member.key), member, member.value)] : [],
  );
}
