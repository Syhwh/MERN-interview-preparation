export function createCachedPipeline(
  ..._steps: Array<(value: any) => any>
): (input: any) => any {
  const cache = new Map<Function, Map<any, any>>();
  throw new Error('Not implemented');
}

export function reduceNestedNumbers<R>(
  _nested: unknown[],
  _reducer: (accumulator: R, value: number) => R,
  _initial: R,
): R {
  throw new Error('Not implemented');
}

export type AssessmentTreeNode = Record<string, any>;

export function collectTreeWhere(
  _node: AssessmentTreeNode,
  _predicate: (node: AssessmentTreeNode) => unknown,
  _childrenKey: string = 'children',
): AssessmentTreeNode[] {
  throw new Error('Not implemented');
}
