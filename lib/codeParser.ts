import { TokenType, Token, tokenize } from './codeTokenizer';

export type AnalysisErrorType =
  | 'SYNTAX_ERROR'
  | 'INVALID_CHARACTER'
  | 'MISSING_ALGORITHME'
  | 'MISSING_DEBUT'
  | 'MISSING_FIN'
  | 'UNCLOSED_BLOCK'
  | 'UNEXPECTED_TOKEN'
  | 'INVALID_DECLARATION'
  | 'MISSING_VALUE'
  | 'DUPLICATE_DECLARATION'
  | 'RESERVED_KEYWORD_AS_VARIABLE'
  | 'MISSING_VARIABLE_NAME'
  | 'TYPE_MISMATCH'
  | 'UNBALANCED_PARENTHESES'
  | 'EMPTY_EXPRESSION';

export interface AnalysisError {
  type: AnalysisErrorType;
  message: string;
  line: number;
  column?: number;
  endColumn?: number;
  token?: string;
  suggestion?: string;
}

export interface ParsedLine {
  type: 'algorithm' | 'variable' | 'constant' | 'begin' | 'end' | 'empty' |
        'input' | 'output' | 'assignment' |
        'if' | 'else' | 'endif' |
        'while' | 'endwhile' |
        'repeat' | 'until' |
        'for' | 'endfor' |
        'function' | 'endfunction' | 'return' | 'call' |
        'error';
  lineNumber: number;
  originalLine: string;

  algorithmName?: string;
  variable?: string;
  variables?: string[];
  variableType?: string;

  constantName?: string;
  constantType?: string;
  constantValue?: string;

  expression?: string;

  condition?: string;

  jumpTarget?: number;
  loopStart?: number;

  forStart?: string;
  forEnd?: string;

  functionName?: string;
  functionParams?: { name: string; type: string }[];
  returnType?: string;
  argsExpression?: string;
}

export interface FunctionDef {
  name: string;
  params: { name: string; type: string }[];
  returnType: string;
  bodyStart: number;
  bodyEnd: number;
}

export interface ParseResult {
  lines: ParsedLine[];
  algorithmName?: string;
  variables: Record<string, string>;
  constants: Record<string, { type: string; value: string }>;
  functions: FunctionDef[];
  errors: string[];
  structuredErrors: AnalysisError[];
  isValid: boolean;
}

function findLineEnd(tokens: Token[], start: number): number {
  let i = start;
  while (i < tokens.length && tokens[i].type !== TokenType.Newline && tokens[i].type !== TokenType.EOF) {
    i++;
  }
  return i;
}

function isPourSeparator(tok: Token | undefined): boolean {
  return tok?.type === TokenType.A;
}

function exprValue(tok: Token): string {
  return tok.type === TokenType.String ? `"${tok.value}"` : tok.value;
}

function lineText(lines: string[], lineNum: number): string {
  const idx = lineNum - 1;
  return idx >= 0 && idx < lines.length ? lines[idx] : '';
}

export function formatError(err: AnalysisError): string {
  return `Ligne ${err.line}: ${err.message}`;
}

export function parseCode(code: string): ParseResult {
  const sourceLines = code.split('\n');
  const allTokens = tokenize(code);

  const lines: ParsedLine[] = [];
  const errors: string[] = [];
  const structuredErrors: AnalysisError[] = [];
  const variables: Record<string, string> = {};

  function addError(
    type: AnalysisErrorType,
    message: string,
    line: number,
    column?: number,
    endColumn?: number,
    token?: string
  ) {
    const err: AnalysisError = { type, message, line };
    if (column !== undefined) err.column = column;
    if (endColumn !== undefined) err.endColumn = endColumn;
    if (token !== undefined) err.token = token;
    structuredErrors.push(err);
    errors.push(formatError(err));
  }
  const constants: Record<string, { type: string; value: string }> = {};
  let algorithmName: string | undefined;
  let inDeclaration = false;
  let inBody = false;
  let hasAlgorithm = false;
  let hasBegin = false;
  let hasEnd = false;

  const functions: FunctionDef[] = [];
  let currentFunction: FunctionDef | null = null;
  const functionStack: number[] = [];

  const ifStack: number[] = [];
  const elseStack: number[] = [];
  const whileStack: number[] = [];
  const repeatStack: number[] = [];
  const forStack: { lineIdx: number; varName: string }[] = [];

  let ti = 0;

  function currentToken(): Token { return allTokens[ti]; }

  function advance() { ti++; }

  function expect(type: TokenType, errorMsg: string): boolean {
    if (currentToken()?.type === type) { advance(); return true; }
    addError('SYNTAX_ERROR', errorMsg, currentToken()?.line ?? 0);
    return false;
  }

  while (ti < allTokens.length) {
    const tok = allTokens[ti];

    if (tok.type === TokenType.Newline || tok.type === TokenType.EOF) {
      ti++;
      continue;
    }

    const lineStart = ti;
    const lineEnd = findLineEnd(allTokens, ti);
    const lineNum = tok.line;
    const originalLine = lineText(sourceLines, lineNum);

    if (tok.type === TokenType.Error) {
      addError('INVALID_CHARACTER', `Caractère invalide "${tok.value}"`, lineNum, tok.col, tok.col + tok.value.length, tok.value);
      lines.push({ type: 'error', lineNumber: lineNum, originalLine });
      ti = lineEnd + 1;
      continue;
    }

    if (!hasAlgorithm) {
      if (tok.type === TokenType.Algorithme) {
        ti++;
        if (currentToken()?.type === TokenType.Identifier) {
          algorithmName = currentToken().value;
          ti++;
        }
        hasAlgorithm = true;
        inDeclaration = true;
        lines.push({ type: 'algorithm', algorithmName, lineNumber: lineNum, originalLine });
        ti = lineEnd + 1;
        continue;
      }
      addError('MISSING_ALGORITHME', 'L\'algorithme doit commencer par "Algorithme Nom"', lineNum);
      lines.push({ type: 'error', lineNumber: lineNum, originalLine });
      ti = lineEnd + 1;
      continue;
    }

    if (inDeclaration && !hasBegin) {
      if (tok.type === TokenType.Debut) {
        hasBegin = true;
        inDeclaration = false;
        inBody = true;
        lines.push({ type: 'begin', lineNumber: lineNum, originalLine });
        ti = lineEnd + 1;
        continue;
      }

      function skipNewlines(): void {
        while (ti < allTokens.length && allTokens[ti].type === TokenType.Newline) {
          ti++;
        }
      }

      function advancePastLine(): void {
        while (ti < allTokens.length && allTokens[ti].type !== TokenType.Newline && allTokens[ti].type !== TokenType.EOF) {
          ti++;
        }
        if (ti < allTokens.length) ti++;
      }

      if (tok.type === TokenType.Variable) {
        ti++;
        skipNewlines();
        if (currentToken()?.type === TokenType.Colon) { ti++; skipNewlines(); }
        const firstName = currentToken();
        if (firstName?.type === TokenType.A) {
          addError('RESERVED_KEYWORD_AS_VARIABLE', '"a" est un mot-clé réservé (séparateur Pour) et ne peut pas être utilisé comme nom de variable', lineNum, firstName.col, firstName.col + 1, 'a');
          advancePastLine();
          continue;
        }
        if (firstName?.type === TokenType.Identifier) {
          const varNames: string[] = [firstName.value];
          ti++;
          while (currentToken()?.type === TokenType.Comma) {
            ti++;
            skipNewlines();
            const next = currentToken();
            if (next?.type === TokenType.Identifier) {
              varNames.push(next.value);
              ti++;
              skipNewlines();
            } else {
              addError('MISSING_VARIABLE_NAME', 'Nom de variable manquant après la virgule', lineNum);
              break;
            }
          }
          if (currentToken()?.type === TokenType.Colon) { ti++; skipNewlines(); }
          let varType = 'Entier';
          const typeTok = currentToken();
          if (typeTok?.type === TokenType.Tableau) {
            ti++;
            let arraySize = '';
            if (currentToken()?.type === TokenType.LBracket) {
              ti++;
              while (ti < allTokens.length && currentToken()?.type !== TokenType.RBracket && currentToken()?.type !== TokenType.Newline) {
                arraySize += currentToken()?.value || '';
                ti++;
              }
              if (currentToken()?.type === TokenType.RBracket) ti++;
            }
            let baseType = 'Entier';
            skipNewlines();
            if (currentToken()?.type === TokenType.Identifier ||
                currentToken()?.type === TokenType.Entier ||
                currentToken()?.type === TokenType.Reel ||
                currentToken()?.type === TokenType.Chaine) {
              baseType = currentToken().value;
              ti++;
            }
            varType = `Tableau[${arraySize}] ${baseType}`;
          } else if (typeTok?.type === TokenType.Identifier ||
              typeTok?.type === TokenType.Entier ||
              typeTok?.type === TokenType.Reel ||
              typeTok?.type === TokenType.Chaine ||
              typeTok?.type === TokenType.Booleen) {
            varType = typeTok.value;
            ti++;
          }
          for (const name of varNames) {
            variables[name] = varType;
          }
          lines.push({
            type: 'variable',
            variable: varNames[0],
            variables: varNames,
            variableType: varType,
            lineNumber: lineNum,
            originalLine,
          });
        } else {
          addError('INVALID_DECLARATION', 'Déclaration Variable invalide — nom de variable attendu après "Variable :"', lineNum);
        }
        advancePastLine();
        continue;
      }

      if (tok.type === TokenType.Constant) {
        ti++;
        skipNewlines();
        if (currentToken()?.type === TokenType.Colon) { ti++; skipNewlines(); }
        if (currentToken()?.type === TokenType.Identifier) {
          const constName = currentToken().value;
          ti++;
          skipNewlines();
          if (currentToken()?.type === TokenType.Colon) { ti++; skipNewlines(); }
          let constType = 'Reel';
          if (currentToken()?.type === TokenType.Identifier ||
              currentToken()?.type === TokenType.Entier ||
              currentToken()?.type === TokenType.Reel ||
              currentToken()?.type === TokenType.Chaine ||
              currentToken()?.type === TokenType.Booleen) {
            constType = currentToken().value;
            ti++;
          }
          skipNewlines();
          if (currentToken()?.type === TokenType.Assign) {
            ti++;
            let constValTokens = '';
            while (ti < allTokens.length && allTokens[ti].type !== TokenType.Newline && allTokens[ti].type !== TokenType.EOF) {
              constValTokens += allTokens[ti].value;
              ti++;
            }
            constants[constName] = { type: constType, value: constValTokens.trim() };
            lines.push({ type: 'constant', constantName: constName, constantType: constType, constantValue: constValTokens.trim(), lineNumber: lineNum, originalLine });
          } else {
            addError('MISSING_VALUE', 'Constante doit avoir une valeur (utilisez ← ou = pour l\'assigner)', lineNum);
          }
        } else {
          addError('INVALID_DECLARATION', 'Déclaration Constant invalide — nom de constante attendu', lineNum);
        }
        advancePastLine();
        continue;
      }

      addError('UNEXPECTED_TOKEN', `Instruction inattendue "${tok.value}" avant "Début"`, lineNum);
      lines.push({ type: 'error', lineNumber: lineNum, originalLine });
      ti = lineEnd + 1;
      continue;
    }

    if (inBody) {
      if (tok.type === TokenType.Fin &&
          ti + 1 < allTokens.length &&
          (allTokens[ti + 1].type === TokenType.Newline || allTokens[ti + 1].type === TokenType.EOF)) {
        hasEnd = true;
        inBody = false;
        lines.push({ type: 'end', lineNumber: lineNum, originalLine });
        ti = lineEnd + 1;
        continue;
      }

      if (tok.type === TokenType.Fin && ti + 1 < allTokens.length) {
        const nextTok = allTokens[ti + 1];
        if (nextTok.type === TokenType.Newline || nextTok.type === TokenType.EOF) {
          hasEnd = true;
          inBody = false;
          lines.push({ type: 'end', lineNumber: lineNum, originalLine });
          ti = lineEnd + 1;
          continue;
        }
      }

      if (tok.type === TokenType.Si) {
        ti++;
        let conditionTokens = '';
        while (ti < lineEnd && allTokens[ti].type !== TokenType.Alors) {
          if (allTokens[ti].type !== TokenType.Newline) {
            conditionTokens += exprValue(allTokens[ti]);
          }
          ti++;
        }
        if (currentToken()?.type === TokenType.Alors) ti++;
        const lineIdx = lines.length;
        ifStack.push(lineIdx);
        lines.push({ type: 'if', condition: conditionTokens.trim(), lineNumber: lineNum, originalLine });
        ti = lineEnd + 1;
        continue;
      }

      if (tok.type === TokenType.Sinon) {
        if (ifStack.length === 0) {
          addError('UNEXPECTED_TOKEN', '"Sinon" inattendu — aucun "Si" correspondant', lineNum);
        } else {
          const ifLineIdx = ifStack[ifStack.length - 1];
          const lineIdx = lines.length;
          lines[ifLineIdx].jumpTarget = lineIdx + 1;
          elseStack.push(lineIdx);
          lines.push({ type: 'else', jumpTarget: -1, lineNumber: lineNum, originalLine });
        }
        ti = lineEnd + 1;
        continue;
      }

      if (tok.type === TokenType.FinSi) {
        const endIdx = lines.length;
        if (elseStack.length > 0 && elseStack[elseStack.length - 1] >= (ifStack.length > 0 ? ifStack[ifStack.length - 1] : -1)) {
          const elseIdx = elseStack.pop()!;
          lines[elseIdx].jumpTarget = endIdx;
        } else if (ifStack.length > 0) {
          lines[ifStack[ifStack.length - 1]].jumpTarget = endIdx;
        }
        if (ifStack.length > 0) ifStack.pop();
        lines.push({ type: 'endif', lineNumber: lineNum, originalLine });
        ti = lineEnd + 1;
        continue;
      }

      if (tok.type === TokenType.TantQue) {
        ti++;
        let conditionTokens = '';
        while (ti < lineEnd && allTokens[ti].type !== TokenType.FAIRE) {
          conditionTokens += exprValue(allTokens[ti]);
          ti++;
        }
        if (currentToken()?.type === TokenType.FAIRE) ti++;
        const lineIdx = lines.length;
        whileStack.push(lineIdx);
        lines.push({ type: 'while', condition: conditionTokens.trim(), lineNumber: lineNum, originalLine });
        ti = lineEnd + 1;
        continue;
      }

      if (tok.type === TokenType.FinTantQue) {
        if (whileStack.length === 0) {
          addError('UNEXPECTED_TOKEN', '"Fin Tant que" inattendu — aucun "Tant que" correspondant', lineNum);
          ti = lineEnd + 1;
          continue;
        }
        const whileIdx = whileStack.pop()!;
        const endIdx = lines.length;
        lines[whileIdx].jumpTarget = endIdx;
        lines.push({ type: 'endwhile', loopStart: whileIdx, lineNumber: lineNum, originalLine });
        ti = lineEnd + 1;
        continue;
      }

      if (tok.type === TokenType.Repeter) {
        const lineIdx = lines.length;
        repeatStack.push(lineIdx);
        lines.push({ type: 'repeat', lineNumber: lineNum, originalLine });
        ti = lineEnd + 1;
        continue;
      }

      if (tok.type === TokenType.Jusqua) {
        if (repeatStack.length === 0) {
          addError('UNEXPECTED_TOKEN', '"Jusqu\'à" inattendu — aucun "Répéter" correspondant', lineNum);
          ti = lineEnd + 1;
          continue;
        }
        ti++;
        let conditionTokens = '';
        while (ti < lineEnd) {
          conditionTokens += exprValue(allTokens[ti]);
          ti++;
        }
        const repeatIdx = repeatStack.pop()!;
        const untilIdx = lines.length;
        lines.push({ type: 'until', condition: conditionTokens.trim(), loopStart: repeatIdx, lineNumber: lineNum, originalLine });
        ti = lineEnd + 1;
        continue;
      }

      if (tok.type === TokenType.Pour) {
        ti++;
        let varName = '';
        if (currentToken()?.type === TokenType.Identifier) {
          varName = currentToken().value;
          ti++;
        }
        if (currentToken()?.type === TokenType.AllantDe) ti++;
        let startTokens = '';
        while (ti < lineEnd && !isPourSeparator(allTokens[ti])) {
          startTokens += exprValue(allTokens[ti]);
          ti++;
        }
        if (isPourSeparator(allTokens[ti])) ti++;
        let endTokens = '';
        while (ti < lineEnd && allTokens[ti].type !== TokenType.FAIRE) {
          endTokens += exprValue(allTokens[ti]);
          ti++;
        }
        if (currentToken()?.type === TokenType.FAIRE) ti++;
        const lineIdx = lines.length;
        forStack.push({ lineIdx, varName });
        lines.push({ type: 'for', variable: varName, forStart: startTokens.trim(), forEnd: endTokens.trim(), jumpTarget: -1, loopStart: -1, lineNumber: lineNum, originalLine });
        ti = lineEnd + 1;
        continue;
      }

      if (tok.type === TokenType.FinPour) {
        if (forStack.length === 0) {
          addError('UNEXPECTED_TOKEN', '"Fin Pour" inattendu — aucun "Pour" correspondant', lineNum);
          ti = lineEnd + 1;
          continue;
        }
        const forInfo = forStack.pop()!;
        const endIdx = lines.length;
        lines[forInfo.lineIdx].jumpTarget = endIdx;
        lines.push({ type: 'endfor', variable: forInfo.varName, loopStart: forInfo.lineIdx, jumpTarget: -1, lineNumber: lineNum, originalLine });
        ti = lineEnd + 1;
        continue;
      }

      if (tok.type === TokenType.Fonction) {
        ti++;
        let fnName = '';
        if (currentToken()?.type === TokenType.Identifier) {
          fnName = currentToken().value;
          ti++;
        }
        const fnParams: { name: string; type: string }[] = [];
        if (currentToken()?.type === TokenType.LParen) {
          ti++;
          while (currentToken() && currentToken().type !== TokenType.RParen && ti < lineEnd) {
            if (currentToken()?.type === TokenType.Identifier) {
              const paramName = currentToken().value;
              ti++;
              let paramType = 'Entier';
              if (currentToken()?.type === TokenType.Colon) ti++;
              if (currentToken()?.type === TokenType.Identifier ||
                  currentToken()?.type === TokenType.Entier ||
                  currentToken()?.type === TokenType.Reel ||
                  currentToken()?.type === TokenType.Chaine ||
                  currentToken()?.type === TokenType.Booleen) {
                paramType = currentToken().value;
                ti++;
              }
              fnParams.push({ name: paramName, type: paramType });
            } else if (currentToken()?.type === TokenType.Comma) {
              ti++;
            } else {
              ti++;
            }
          }
          if (currentToken()?.type === TokenType.RParen) ti++;
        }
        let fnReturnType = 'void';
        if (currentToken()?.type === TokenType.Colon) {
          ti++;
          if (currentToken()?.type === TokenType.Identifier ||
              currentToken()?.type === TokenType.Entier ||
              currentToken()?.type === TokenType.Reel ||
              currentToken()?.type === TokenType.Chaine ||
              currentToken()?.type === TokenType.Booleen) {
            fnReturnType = currentToken().value;
            ti++;
          }
        }
        const funcDef: FunctionDef = {
          name: fnName,
          params: fnParams,
          returnType: fnReturnType,
          bodyStart: lines.length,
          bodyEnd: -1,
        };
        functions.push(funcDef);
        currentFunction = funcDef;
        functionStack.push(lines.length);
        lines.push({ type: 'function', functionName: fnName, functionParams: fnParams, returnType: fnReturnType, lineNumber: lineNum, originalLine });
        ti = lineEnd + 1;
        continue;
      }

      if (tok.type === TokenType.FinFonction) {
        if (currentFunction) {
          currentFunction.bodyEnd = lines.length;
          currentFunction = null;
        }
        if (functionStack.length > 0) functionStack.pop();
        lines.push({ type: 'endfunction', lineNumber: lineNum, originalLine });
        ti = lineEnd + 1;
        continue;
      }

      if (tok.type === TokenType.Retourner) {
        ti++;
        let exprTokens = '';
        while (ti < lineEnd) {
          exprTokens += exprValue(allTokens[ti]);
          ti++;
        }
        lines.push({ type: 'return', expression: exprTokens.trim(), lineNumber: lineNum, originalLine });
        ti = lineEnd + 1;
        continue;
      }

      if (tok.type === TokenType.Lire) {
        ti++;
        if (currentToken()?.type === TokenType.LParen) ti++;
        const varNames: string[] = [];
        if (currentToken()?.type === TokenType.Identifier) {
          varNames.push(currentToken().value);
          ti++;
        }
        while (currentToken()?.type === TokenType.Comma) {
          ti++;
          if (currentToken()?.type === TokenType.Identifier) {
            varNames.push(currentToken().value);
            ti++;
          } else {
            addError('MISSING_VARIABLE_NAME', 'Nom de variable manquant après la virgule dans Lire', lineNum);
            break;
          }
        }
        if (currentToken()?.type === TokenType.RParen) ti++;
        const inputLine: ParsedLine = {
          type: 'input',
          variable: varNames[0] || '',
          variables: varNames,
          lineNumber: lineNum,
          originalLine,
        };
        lines.push(inputLine);
        ti = lineEnd + 1;
        continue;
      }

      if (tok.type === TokenType.Ecrire) {
        ti++;
        if (currentToken()?.type === TokenType.LParen) ti++;
        let exprTokens = '';
        let parenDepth = 1;
        while (ti < lineEnd) {
          if (currentToken()?.type === TokenType.LParen) parenDepth++;
          if (currentToken()?.type === TokenType.RParen) {
            parenDepth--;
            if (parenDepth === 0) { ti++; break; }
          }
          exprTokens += exprValue(allTokens[ti]);
          ti++;
        }
        lines.push({ type: 'output', expression: exprTokens.trim(), lineNumber: lineNum, originalLine });
        ti = lineEnd + 1;
        continue;
      }

      if (tok.type === TokenType.Identifier) {
        const idName = tok.value;
        ti++;
        const nextTok = currentToken();
        if (nextTok?.type === TokenType.Assign) {
          ti++;
          let exprTokens = '';
          while (ti < lineEnd) {
            exprTokens += exprValue(allTokens[ti]);
            ti++;
          }
          const trimmedExpr = exprTokens.trim();
          const callMatch = trimmedExpr.match(/^([a-zA-Z_\u00C0-\u024F]\w*)\s*\(/);
          if (callMatch) {
            const fnName = callMatch[1];
            const afterFn = trimmedExpr.slice(fnName.length).trim();
            let parenDepth = 0;
            let argStr = '';
            let started = false;
            for (let i = 0; i < afterFn.length; i++) {
              const c = afterFn[i];
              if (c === '(') {
                if (!started) { started = true; parenDepth = 1; }
                else { parenDepth++; argStr += c; }
              } else if (c === ')') {
                if (parenDepth === 1) break;
                parenDepth--;
                argStr += c;
              } else if (started) {
                argStr += c;
              }
            }
            lines.push({ type: 'call', functionName: fnName, expression: argStr.trim(), variable: idName, lineNumber: lineNum, originalLine });
          } else {
            lines.push({ type: 'assignment', variable: idName, expression: trimmedExpr, lineNumber: lineNum, originalLine });
          }
          ti = lineEnd + 1;
          continue;
        }
        if (nextTok?.type === TokenType.LParen) {
          ti++;
          let parenDepth = 1;
          let argTokens = '';
          while (ti < lineEnd && parenDepth > 0) {
            if (currentToken()?.type === TokenType.LParen) parenDepth++;
            if (currentToken()?.type === TokenType.RParen) {
              parenDepth--;
              if (parenDepth === 0) { ti++; break; }
            }
            argTokens += allTokens[ti].value;
            ti++;
          }
          lines.push({ type: 'call', expression: argTokens.trim(), functionName: idName, lineNumber: lineNum, originalLine });
          ti = lineEnd + 1;
          continue;
        }
        if (nextTok?.type === TokenType.LBracket) {
          ti++;
          let indexTokens = '';
          let bracketDepth = 1;
          while (ti < lineEnd && bracketDepth > 0) {
            const t = currentToken();
            if (t?.type === TokenType.LBracket) bracketDepth++;
            if (t?.type === TokenType.RBracket) {
              bracketDepth--;
              if (bracketDepth === 0) { ti++; break; }
            }
            indexTokens += t?.value ?? '';
            ti++;
          }
          if (currentToken()?.type === TokenType.Assign) {
            ti++;
            let exprTokens = '';
            while (ti < lineEnd) {
              exprTokens += exprValue(allTokens[ti]);
              ti++;
            }
            lines.push({ type: 'assignment', variable: `${idName}[${indexTokens.trim()}]`, expression: exprTokens.trim(), lineNumber: lineNum, originalLine });
            ti = lineEnd + 1;
            continue;
          }
          ti = lineEnd + 1;
          addError('SYNTAX_ERROR', `Syntaxe invalide — "${originalLine}"`, lineNum);
          lines.push({ type: 'error', lineNumber: lineNum, originalLine });
          continue;
        }
        ti = lineEnd + 1;
        addError('SYNTAX_ERROR', `Syntaxe invalide — "${originalLine}"`, lineNum);
        lines.push({ type: 'error', lineNumber: lineNum, originalLine });
        continue;
      }

      if (tok.type === TokenType.Number || tok.type === TokenType.Minus || tok.type === TokenType.LParen) {
        addError('EMPTY_EXPRESSION', `Expression non assignée — "${originalLine}"`, lineNum);
        lines.push({ type: 'error', lineNumber: lineNum, originalLine });
        ti = lineEnd + 1;
        continue;
      }

      addError('UNEXPECTED_TOKEN', `Instruction inattendue "${tok.value}"`, lineNum);
      lines.push({ type: 'error', lineNumber: lineNum, originalLine });
      ti = lineEnd + 1;
      continue;
    }

    ti = lineEnd + 1;
  }

  if (ifStack.length > 0) {
    addError('UNCLOSED_BLOCK', '"Si" non fermé (manque "Fin Si")', sourceLines.length);
  }
  if (whileStack.length > 0) {
    addError('UNCLOSED_BLOCK', '"Tant que" non fermé (manque "Fin Tant que")', sourceLines.length);
  }
  if (repeatStack.length > 0) {
    addError('UNCLOSED_BLOCK', '"Répéter" non fermé (manque "Jusqu\'à")', sourceLines.length);
  }
  if (forStack.length > 0) {
    addError('UNCLOSED_BLOCK', '"Pour" non fermé (manque "Fin Pour")', sourceLines.length);
  }

  if (!hasBegin) {
    structuredErrors.unshift({ type: 'MISSING_DEBUT', message: 'L\'algorithme doit contenir "Début"', line: 1 });
    errors.unshift(formatError(structuredErrors[0]));
  }
  if (!hasEnd && hasBegin) {
    addError('MISSING_FIN', 'L\'algorithme doit se terminer par "Fin"', sourceLines.length);
  }

  return {
    lines,
    algorithmName,
    variables,
    constants,
    functions,
    errors,
    structuredErrors,
    isValid: errors.length === 0,
  };
}

export function extractVariablesFromCode(code: string): string[] {
  const parsed = parseCode(code);
  const allVariables = new Set(Object.keys(parsed.variables));
  parsed.lines.forEach((line) => {
    if (line.type === 'input' && line.variable) {
      allVariables.add(line.variable);
    } else if (line.type === 'assignment' && line.variable) {
      allVariables.add(line.variable);
    } else if (line.type === 'for' && line.variable) {
      allVariables.add(line.variable);
    }
  });
  return Array.from(allVariables);
}

export function extractVariablesFromExpressionForParser(expression: string): string[] {
  const withoutStrings = expression.replace(/"([^"]*)"/g, '');
  const varPattern = /[a-zA-Z_\u00C0-\u024F][a-zA-Z0-9_\u00C0-\u024F]*/g;
  const matches = withoutStrings.match(varPattern) || [];
  const keywords = new Set(['PI', 'e', 'Vrai', 'Faux', 'vrai', 'faux']);
  return Array.from(new Set(matches.filter((v) => !keywords.has(v) && isNaN(Number(v)))));
}
