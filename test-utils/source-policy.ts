import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const UNSOLVED_MARKER = '@unsolved'

export type SelectedImplementation = {
  path: string
  sourceFile: ts.SourceFile
}

/**
 * Resolve the implementation that Vitest loads for a dual-language exercise.
 *
 * This mirrors `solution-target` and `language-pick`: solution runs use the
 * JavaScript reference, while learner runs prefer a claimed TypeScript file
 * and otherwise use JavaScript.
 */
export function loadSelectedImplementation(testModuleUrl: string): SelectedImplementation {
  const testPath = fileURLToPath(testModuleUrl)
  const exerciseDirectory = resolve(dirname(testPath), '..')
  let implementationPath: string

  if (process.env.TEST_TARGET === 'solution') {
    const tsSolution = resolve(exerciseDirectory, 'solution/index.ts')
    implementationPath = existsSync(tsSolution)
      ? tsSolution
      : resolve(exerciseDirectory, 'solution/index.js')
  } else {
    const jsPath = resolve(exerciseDirectory, 'src/index.js')
    const tsPath = resolve(exerciseDirectory, 'src/index.ts')
    const jsSolved =
      existsSync(jsPath) && !readFileSync(jsPath, 'utf8').includes(UNSOLVED_MARKER)
    const tsSolved =
      existsSync(tsPath) && !readFileSync(tsPath, 'utf8').includes(UNSOLVED_MARKER)

    implementationPath = tsSolved || !existsSync(jsPath) ? tsPath : jsPath

    // Match language-pick's documented fallback when neither file is claimed.
    if (!jsSolved && !tsSolved) implementationPath = jsPath
  }

  const source = readFileSync(implementationPath, 'utf8')
  return {
    path: implementationPath,
    sourceFile: ts.createSourceFile(
      implementationPath,
      source,
      ts.ScriptTarget.Latest,
      true,
      implementationPath.endsWith('.ts') ? ts.ScriptKind.TS : ts.ScriptKind.JS,
    ),
  }
}

export function findFunction(sourceFile: ts.SourceFile, name: string): ts.Node {
  let match: ts.Node | undefined

  for (const statement of sourceFile.statements) {
    if (ts.isFunctionDeclaration(statement) && statement.name?.text === name) {
      match = statement
      break
    }

    if (ts.isVariableStatement(statement)) {
      const declaration = statement.declarationList.declarations.find(
        (candidate) => ts.isIdentifier(candidate.name) && candidate.name.text === name,
      )
      if (
        declaration?.initializer &&
        (ts.isArrowFunction(declaration.initializer) ||
          ts.isFunctionExpression(declaration.initializer))
      ) {
        match = declaration.initializer
        break
      }
    }
  }

  if (!match) throw new Error(`Could not find function "${name}" in ${sourceFile.fileName}`)
  return match
}

function someDescendant(node: ts.Node, predicate: (candidate: ts.Node) => boolean): boolean {
  if (predicate(node)) return true
  let found = false
  node.forEachChild((child) => {
    if (!found && someDescendant(child, predicate)) found = true
  })
  return found
}

function visitImplementation(
  root: ts.Node,
  visitor: (candidate: ts.Node) => void,
): void {
  const visit = (candidate: ts.Node): void => {
    visitor(candidate)
    candidate.forEachChild((child) => {
      if (child !== root && ts.isFunctionLike(child)) return
      visit(child)
    })
  }
  visit(root)
}

function unwrapExpression(expression: ts.Expression): ts.Expression {
  let current = expression
  while (
    ts.isParenthesizedExpression(current) ||
    ts.isAwaitExpression(current)
  ) {
    current = current.expression
  }
  return current
}

function directReturnExpressions(node: ts.Node): ts.Expression[] {
  const expressions: ts.Expression[] = []
  if (ts.isArrowFunction(node) && !ts.isBlock(node.body)) {
    expressions.push(unwrapExpression(node.body))
  }
  visitImplementation(node, (candidate) => {
    if (ts.isReturnStatement(candidate) && candidate.expression) {
      expressions.push(unwrapExpression(candidate.expression))
    }
  })
  return expressions
}

export function hasLoopStatement(node: ts.Node): boolean {
  return someDescendant(
    node,
    (candidate) =>
      ts.isForStatement(candidate) ||
      ts.isForInStatement(candidate) ||
      ts.isForOfStatement(candidate) ||
      ts.isWhileStatement(candidate) ||
      ts.isDoStatement(candidate),
  )
}

export function hasAwaitExpression(node: ts.Node): boolean {
  return someDescendant(node, ts.isAwaitExpression)
}

export function hasAsyncModifier(node: ts.Node): boolean {
  return (
    ts.canHaveModifiers(node) &&
    ts
      .getModifiers(node)
      ?.some((modifier) => modifier.kind === ts.SyntaxKind.AsyncKeyword) === true
  )
}

export function hasExplicitReturnType(node: ts.Node): boolean {
  return (
    (ts.isFunctionDeclaration(node) ||
      ts.isFunctionExpression(node) ||
      ts.isArrowFunction(node)) &&
    node.type !== undefined
  )
}

export type UnsafeTypeConstruct =
  | 'any'
  | 'as-expression'
  | 'type-assertion'
  | 'non-null-assertion'

export function unsafeTypeConstructs(node: ts.Node): UnsafeTypeConstruct[] {
  const constructs = new Set<UnsafeTypeConstruct>()

  const visit = (candidate: ts.Node): void => {
    if (candidate.kind === ts.SyntaxKind.AnyKeyword) constructs.add('any')
    if (ts.isAsExpression(candidate)) constructs.add('as-expression')
    if (ts.isTypeAssertionExpression(candidate)) constructs.add('type-assertion')
    if (ts.isNonNullExpression(candidate)) constructs.add('non-null-assertion')
    candidate.forEachChild(visit)
  }

  visit(node)
  return [...constructs]
}

export function hasTypeofGuardFor(
  node: ts.Node,
  identifierName: string,
): boolean {
  let found = false
  visitImplementation(node, (candidate) => {
    if (found || !ts.isIfStatement(candidate)) return
    found = someDescendant(
      candidate.expression,
      (conditionNode) =>
        ts.isTypeOfExpression(conditionNode) &&
        ts.isIdentifier(conditionNode.expression) &&
        conditionNode.expression.text === identifierName,
    )
  })
  return found
}

export function directlyReturnsParameterMethod(
  node: ts.Node,
  parameterName: string,
  methodName: string,
): boolean {
  return directReturnExpressions(node).some(
    (expression) =>
      ts.isCallExpression(expression) &&
      ts.isPropertyAccessExpression(expression.expression) &&
      ts.isIdentifier(expression.expression.expression) &&
      expression.expression.expression.text === parameterName &&
      expression.expression.name.text === methodName,
  )
}

export function arrayBindingFeedsReturn(
  node: ts.Node,
  parameterName: string,
  mode: 'swap' | 'head' | 'rest',
): boolean {
  const bindings: ts.ArrayBindingPattern[] = []
  visitImplementation(node, (candidate) => {
    if (
      ts.isVariableDeclaration(candidate) &&
      ts.isArrayBindingPattern(candidate.name) &&
      candidate.initializer &&
      ts.isIdentifier(candidate.initializer) &&
      candidate.initializer.text === parameterName
    ) {
      bindings.push(candidate.name)
    }
  })

  const returns = directReturnExpressions(node)
  return bindings.some((binding) => {
    if (mode === 'swap') {
      const [first, second] = binding.elements
      if (
        !first ||
        !second ||
        !ts.isBindingElement(first) ||
        !ts.isBindingElement(second) ||
        !ts.isIdentifier(first.name) ||
        !ts.isIdentifier(second.name)
      ) {
        return false
      }
      const firstName = first.name.text
      const secondName = second.name.text
      return returns.some(
        (expression) => {
          if (
            !ts.isArrayLiteralExpression(expression) ||
            expression.elements.length !== 2
          ) {
            return false
          }
          const [returnedFirst, returnedSecond] = expression.elements
          return (
            returnedFirst !== undefined &&
            returnedSecond !== undefined &&
            ts.isIdentifier(returnedFirst) &&
            returnedFirst.text === secondName &&
            ts.isIdentifier(returnedSecond) &&
            returnedSecond.text === firstName
          )
        },
      )
    }

    if (mode === 'head') {
      const [first] = binding.elements
      if (!first || !ts.isBindingElement(first) || !ts.isIdentifier(first.name)) {
        return false
      }
      const firstName = first.name.text
      return returns.some(
        (expression) =>
          ts.isIdentifier(expression) && expression.text === firstName,
      )
    }

    const [omitted, tail] = binding.elements
    if (
      !omitted ||
      !ts.isOmittedExpression(omitted) ||
      !tail ||
      !ts.isBindingElement(tail) ||
      tail.dotDotDotToken === undefined ||
      !ts.isIdentifier(tail.name)
    ) {
      return false
    }
    const tailName = tail.name.text
    return returns.some(
      (expression) =>
        ts.isIdentifier(expression) && expression.text === tailName,
    )
  })
}

export function directlyReturnedObjectSpreads(node: ts.Node): string[] {
  for (const expression of directReturnExpressions(node)) {
    if (!ts.isObjectLiteralExpression(expression)) continue
    const identifiers = expression.properties.map((property) =>
      ts.isSpreadAssignment(property) && ts.isIdentifier(property.expression)
        ? property.expression.text
        : undefined,
    )
    if (identifiers.every((identifier) => identifier !== undefined)) {
      return identifiers
    }
  }
  return []
}

export function directlyReturnsStaticCall(
  node: ts.Node,
  objectName: string,
  methodName: string,
  parameterName: string,
): boolean {
  return directReturnExpressions(node).some((expression) =>
    isStaticCallWithParameter(expression, objectName, methodName, parameterName),
  )
}

function isStaticCallWithParameter(
  expression: ts.Expression,
  objectName: string,
  methodName: string,
  parameterName: string,
): boolean {
  const unwrapped = unwrapExpression(expression)
  const [argument] = ts.isCallExpression(unwrapped)
    ? unwrapped.arguments
    : []
  return (
    ts.isCallExpression(unwrapped) &&
    ts.isPropertyAccessExpression(unwrapped.expression) &&
    ts.isIdentifier(unwrapped.expression.expression) &&
    unwrapped.expression.expression.text === objectName &&
    unwrapped.expression.name.text === methodName &&
    unwrapped.arguments.length === 1 &&
    argument !== undefined &&
    ts.isIdentifier(argument) &&
    argument.text === parameterName
  )
}

export function staticCallResultFeedsProcessing(
  node: ts.Node,
  objectName: string,
  methodName: string,
  parameterName: string,
): boolean {
  const bindings = new Set<string>()
  visitImplementation(node, (candidate) => {
    if (
      ts.isVariableDeclaration(candidate) &&
      ts.isIdentifier(candidate.name) &&
      candidate.initializer &&
      isStaticCallWithParameter(
        candidate.initializer,
        objectName,
        methodName,
        parameterName,
      )
    ) {
      bindings.add(candidate.name.text)
    }
  })

  let consumed = false
  visitImplementation(node, (candidate) => {
    if (
      ts.isForOfStatement(candidate) &&
      ts.isIdentifier(candidate.expression) &&
      bindings.has(candidate.expression.text)
    ) {
      consumed = true
    }
    if (
      ts.isCallExpression(candidate) &&
      ts.isPropertyAccessExpression(candidate.expression) &&
      ts.isIdentifier(candidate.expression.expression) &&
      bindings.has(candidate.expression.expression.text)
    ) {
      consumed = true
    }
  })
  return consumed
}

export function returnsFunctionConstructingPromise(node: ts.Node): boolean {
  return directReturnExpressions(node).some((expression) => {
    if (!ts.isFunctionExpression(expression) && !ts.isArrowFunction(expression)) {
      return false
    }
    return directReturnExpressions(expression).some(
      (returned) =>
        ts.isNewExpression(returned) &&
        ts.isIdentifier(returned.expression) &&
        returned.expression.text === 'Promise',
    )
  })
}

export function usesNodeUtilPromisify(sourceFile: ts.SourceFile): boolean {
  return someDescendant(sourceFile, (candidate) => {
    if (
      ts.isImportDeclaration(candidate) &&
      ts.isStringLiteral(candidate.moduleSpecifier) &&
      ['node:util', 'util'].includes(candidate.moduleSpecifier.text)
    ) {
      const clause = candidate.importClause
      if (!clause) return false
      if (clause.name?.text === 'promisify') return true
      if (clause.namedBindings && ts.isNamedImports(clause.namedBindings)) {
        return clause.namedBindings.elements.some(
          (element) =>
            (element.propertyName ?? element.name).text === 'promisify',
        )
      }
      return false
    }
    return (
      ts.isCallExpression(candidate) &&
      ts.isPropertyAccessExpression(candidate.expression) &&
      ts.isIdentifier(candidate.expression.expression) &&
      candidate.expression.name.text === 'promisify'
    )
  })
}

export function directlyReturnsNullishCoalescing(
  node: ts.Node,
  leftIdentifierName?: string,
): boolean {
  return directReturnExpressions(node).some((expression) => {
    if (
      !ts.isBinaryExpression(expression) ||
      expression.operatorToken.kind !== ts.SyntaxKind.QuestionQuestionToken
    ) {
      return false
    }
    return (
      leftIdentifierName === undefined ||
      (ts.isIdentifier(expression.left) &&
        expression.left.text === leftIdentifierName)
    )
  })
}

export function directlyReturnsOptionalCallCoalesced(
  node: ts.Node,
  parameterName: string,
): boolean {
  return directReturnExpressions(node).some((expression) => {
    if (
      !ts.isBinaryExpression(expression) ||
      expression.operatorToken.kind !== ts.SyntaxKind.QuestionQuestionToken
    ) {
      return false
    }
    return someDescendant(
      expression.left,
      (candidate) =>
        ts.isPropertyAccessExpression(candidate) &&
        candidate.questionDotToken !== undefined &&
        ts.isIdentifier(candidate.expression) &&
        candidate.expression.text === parameterName,
    )
  })
}

export function directPromiseChainSteps(
  node: ts.Node,
  initialFunction: string,
  parameterName: string,
): string[] {
  const [returned] = directReturnExpressions(node)
  if (!returned) return []

  const collect = (expression: ts.Expression): string[] | undefined => {
    const current = unwrapExpression(expression)
    const [firstArgument] = ts.isCallExpression(current)
      ? current.arguments
      : []
    if (
      ts.isCallExpression(current) &&
      ts.isIdentifier(current.expression) &&
      current.expression.text === initialFunction &&
      current.arguments.length === 1 &&
      firstArgument !== undefined &&
      ts.isIdentifier(firstArgument) &&
      firstArgument.text === parameterName
    ) {
      return [initialFunction]
    }
    if (
      !ts.isCallExpression(current) ||
      !ts.isPropertyAccessExpression(current.expression) ||
      current.expression.name.text !== 'then' ||
      current.arguments.length !== 1
    ) {
      return undefined
    }
    const prior = collect(current.expression.expression)
    const callback = current.arguments[0]
    if (
      !prior ||
      callback === undefined ||
      (!ts.isArrowFunction(callback) && !ts.isFunctionExpression(callback))
    ) {
      return undefined
    }
    const callbackExpression = ts.isBlock(callback.body)
      ? directReturnExpressions(callback)[0]
      : unwrapExpression(callback.body)
    if (
      !callbackExpression ||
      !ts.isCallExpression(callbackExpression) ||
      !ts.isIdentifier(callbackExpression.expression)
    ) {
      return undefined
    }
    return [...prior, callbackExpression.expression.text]
  }

  return collect(returned) ?? []
}

export function directlyCatchesWithFallback(
  node: ts.Node,
  promiseParameter: string,
  fallbackParameter: string,
): boolean {
  return directReturnExpressions(node).some((expression) => {
    if (
      !ts.isCallExpression(expression) ||
      !ts.isPropertyAccessExpression(expression.expression) ||
      !ts.isIdentifier(expression.expression.expression) ||
      expression.expression.expression.text !== promiseParameter ||
      expression.expression.name.text !== 'catch' ||
      expression.arguments.length !== 1
    ) {
      return false
    }
    const callback = expression.arguments[0]
    if (
      callback === undefined ||
      (!ts.isArrowFunction(callback) && !ts.isFunctionExpression(callback))
    ) {
      return false
    }
    const callbackExpression = ts.isBlock(callback.body)
      ? directReturnExpressions(callback)[0]
      : unwrapExpression(callback.body)
    return (
      callbackExpression !== undefined &&
      ts.isIdentifier(callbackExpression) &&
      callbackExpression.text === fallbackParameter
    )
  })
}

export function awaitedCallNames(node: ts.Node): string[] {
  const names: string[] = []
  visitImplementation(node, (candidate) => {
    if (
      ts.isAwaitExpression(candidate) &&
      ts.isCallExpression(candidate.expression) &&
      ts.isIdentifier(candidate.expression.expression)
    ) {
      names.push(candidate.expression.expression.text)
    }
  })
  return names
}
