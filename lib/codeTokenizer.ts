export enum TokenType {
  Algorithme, Variable, Constant, Debut, Fin,
  Lire, Ecrire,
  Si, Alors, Sinon, FinSi,
  Pour, AllantDe, A, FAIRE, FinPour,
  TantQue, Faire, FinTantQue,
  Repeter, Jusqua,
  Vrai, Faux,

  Fonction, FinFonction, Retourner,
  Procedure, FinProcedure,

  Entier, Reel, Chaine, Booleen, Tableau,

  Assign,
  Plus, Minus, Multiply, Divide,
  Modulo,
  Equals, NotEquals,
  LessThan, GreaterThan, LessEqual, GreaterEqual,
  And, Or, Not,

  LParen, RParen, LBracket, RBracket, Colon, Comma,
  Newline,

  Identifier, Number, String,

  EOF, Error,
}

export interface Token {
  type: TokenType;
  value: string;
  line: number;
  col: number;
}

const KEYWORDS: Record<string, TokenType> = {
  'algorithme': TokenType.Algorithme,
  'variable': TokenType.Variable,
  'constant': TokenType.Constant,
  'début': TokenType.Debut,
  'debut': TokenType.Debut,
  'fin': TokenType.Fin,
  'lire': TokenType.Lire,
  'écrire': TokenType.Ecrire,
  'ecrire': TokenType.Ecrire,
  'si': TokenType.Si,
  'alors': TokenType.Alors,
  'sinon': TokenType.Sinon,
  'finsi': TokenType.FinSi,
  'fin si': TokenType.FinSi,
  'pour': TokenType.Pour,
  'allant de': TokenType.AllantDe,
  'allant_de': TokenType.AllantDe,
  'à': TokenType.A,
  'a': TokenType.A,
  'faire': TokenType.FAIRE,
  'finpour': TokenType.FinPour,
  'fin pour': TokenType.FinPour,
  'tant que': TokenType.TantQue,
  'tantque': TokenType.TantQue,
  'fintant que': TokenType.FinTantQue,
  'fin tant que': TokenType.FinTantQue,
  'fintantque': TokenType.FinTantQue,
  'répéter': TokenType.Repeter,
  'repeter': TokenType.Repeter,
  'jusqu\'à': TokenType.Jusqua,
  'jusqu\'a': TokenType.Jusqua,
  'jusqua': TokenType.Jusqua,
  'vrai': TokenType.Vrai,
  'faux': TokenType.Faux,
  'entier': TokenType.Entier,
  'réel': TokenType.Reel,
  'reel': TokenType.Reel,
  'chaîne': TokenType.Chaine,
  'chaine': TokenType.Chaine,
  'booléen': TokenType.Booleen,
  'booleen': TokenType.Booleen,
  'tableau': TokenType.Tableau,
  'et': TokenType.And,
  'ou': TokenType.Or,
  'non': TokenType.Not,
  'fonction': TokenType.Fonction,
  'finfonction': TokenType.FinFonction,
  'fin fonction': TokenType.FinFonction,
  'procedure': TokenType.Procedure,
  'finprocedure': TokenType.FinProcedure,
  'fin procedure': TokenType.FinProcedure,
  'retourner': TokenType.Retourner,
};

export function tokenize(code: string): Token[] {
  const tokens: Token[] = [];
  let pos = 0;
  let line = 1;
  let col = 1;

  function addToken(type: TokenType, value: string) {
    tokens.push({ type, value, line, col });
  }

  while (pos < code.length) {
    const ch = code[pos];

    if (ch === '\n') {
      addToken(TokenType.Newline, '\n');
      line++;
      col = 1;
      pos++;
      continue;
    }

    if (ch === '\r') {
      pos++;
      col++;
      continue;
    }

    if (ch === ' ' || ch === '\t') {
      pos++;
      col++;
      continue;
    }

    if (ch === '/' && code[pos + 1] === '/') {
      const end = code.indexOf('\n', pos);
      if (end === -1) break;
      pos = end;
      continue;
    }

    if (ch === '{') {
      const end = code.indexOf('}', pos);
      if (end === -1) break;
      col += (end - pos + 1);
      pos = end + 1;
      continue;
    }

    if (ch === '←') {
      addToken(TokenType.Assign, '←');
      pos++;
      col++;
      continue;
    }

    if (ch === '=' && code[pos + 1] === '=') {
      addToken(TokenType.Equals, '==');
      pos += 2;
      col += 2;
      continue;
    }

    if (ch === '!' && code[pos + 1] === '=') {
      addToken(TokenType.NotEquals, '!=');
      pos += 2;
      col += 2;
      continue;
    }

    if (ch === '<' && code[pos + 1] === '-') {
      addToken(TokenType.Assign, '<-');
      pos += 2;
      col += 2;
      continue;
    }

    if (ch === '<' && code[pos + 1] === '=') {
      addToken(TokenType.LessEqual, '<=');
      pos += 2;
      col += 2;
      continue;
    }

    if (ch === '>' && code[pos + 1] === '=') {
      addToken(TokenType.GreaterEqual, '>=');
      pos += 2;
      col += 2;
      continue;
    }

    if (ch === '=') {
      addToken(TokenType.Assign, '=');
      pos++;
      col++;
      continue;
    }

    if (ch === '+') { addToken(TokenType.Plus, '+'); pos++; col++; continue; }
    if (ch === '-') { addToken(TokenType.Minus, '-'); pos++; col++; continue; }
    if (ch === '*') { addToken(TokenType.Multiply, '*'); pos++; col++; continue; }
    if (ch === '/') { addToken(TokenType.Divide, '/'); pos++; col++; continue; }
    if (ch === '%') { addToken(TokenType.Modulo, '%'); pos++; col++; continue; }
    if (ch === '<') { addToken(TokenType.LessThan, '<'); pos++; col++; continue; }
    if (ch === '>') { addToken(TokenType.GreaterThan, '>'); pos++; col++; continue; }
    if (ch === '(') { addToken(TokenType.LParen, '('); pos++; col++; continue; }
    if (ch === ')') { addToken(TokenType.RParen, ')'); pos++; col++; continue; }
    if (ch === '[') { addToken(TokenType.LBracket, '['); pos++; col++; continue; }
    if (ch === ']') { addToken(TokenType.RBracket, ']'); pos++; col++; continue; }
    if (ch === ':') { addToken(TokenType.Colon, ':'); pos++; col++; continue; }
    if (ch === ',') { addToken(TokenType.Comma, ','); pos++; col++; continue; }
    if (ch === '"') {
      const startCol = col;
      pos++; col++;
      let str = '';
      while (pos < code.length && code[pos] !== '"' && code[pos] !== '\n') {
        str += code[pos];
        pos++;
        col++;
      }
      if (pos < code.length && code[pos] === '"') {
        pos++; col++;
      }
      tokens.push({ type: TokenType.String, value: str, line, col: startCol });
      continue;
    }

    if (/[a-zA-Z\u00C0-\u024F_]/.test(ch)) {
      const startCol = col;
      let word = '';
      while (pos < code.length && /[a-zA-Z\u00C0-\u024F_0-9]/.test(code[pos])) {
        word += code[pos];
        pos++;
        col++;
      }

      const lowerWord = word.toLowerCase();

      if (lowerWord === 'fin') {
        const startPos = pos;
        const saveCol = col;
        while (pos < code.length && code[pos] === ' ') { pos++; col++; }
        let nextWord = '';
        while (pos < code.length && /[a-zA-Z\u00C0-\u024F_]/.test(code[pos])) {
          nextWord += code[pos];
          pos++;
          col++;
        }
        let combined = (lowerWord + ' ' + nextWord.toLowerCase()).trim();
        if (KEYWORDS[combined] !== undefined) {
          addToken(KEYWORDS[combined], word + ' ' + nextWord);
          continue;
        }
        if (nextWord) {
          const twoWordPos = pos;
          const twoWordCol = col;
          while (pos < code.length && code[pos] === ' ') { pos++; col++; }
          let thirdWord = '';
          while (pos < code.length && /[a-zA-Z\u00C0-\u024F_]/.test(code[pos])) {
            thirdWord += code[pos];
            pos++;
            col++;
          }
          if (thirdWord) {
            const combined2 = (combined + ' ' + thirdWord.toLowerCase()).trim();
            if (KEYWORDS[combined2] !== undefined) {
              addToken(KEYWORDS[combined2], word + ' ' + nextWord + ' ' + thirdWord);
              continue;
            }
            pos = twoWordPos;
            col = twoWordCol;
          }
          pos = startPos;
          col = saveCol;
        }
        addToken(TokenType.Identifier, word);
        continue;
      }

      if (lowerWord === 'allant') {
        const startPos = pos;
        const saveCol = col;
        while (pos < code.length && code[pos] === ' ') { pos++; col++; }
        let nextWord = '';
        while (pos < code.length && /[a-zA-Z\u00C0-\u024F_]/.test(code[pos])) {
          nextWord += code[pos];
          pos++;
          col++;
        }
        const combined = (lowerWord + ' ' + nextWord.toLowerCase()).trim();
        if (KEYWORDS[combined] !== undefined) {
          addToken(KEYWORDS[combined], word + ' ' + nextWord);
          continue;
        }
        if (nextWord) {
          pos = startPos;
          col = saveCol;
        }
        addToken(TokenType.Identifier, word);
        continue;
      }

      if (lowerWord === 'tant') {
        const startPos = pos;
        const saveCol = col;
        while (pos < code.length && code[pos] === ' ') { pos++; col++; }
        let nextWord = '';
        while (pos < code.length && /[a-zA-Z\u00C0-\u024F_]/.test(code[pos])) {
          nextWord += code[pos];
          pos++;
          col++;
        }
        if (nextWord.toLowerCase() === 'que') {
          addToken(TokenType.TantQue, word + ' ' + nextWord);
          continue;
        }
        if (nextWord) {
          pos = startPos;
          col = saveCol;
        }
        addToken(TokenType.Identifier, word);
        continue;
      }

      if (lowerWord === 'jusqu') {
        if (code[pos] === "'") {
          pos++; col++;
          const startPos = pos;
          const saveCol = col;
          let nextWord = '';
          while (pos < code.length && /[a-zA-Z\u00C0-\u024F_]/.test(code[pos])) {
            nextWord += code[pos];
            pos++;
            col++;
          }
          const combined = "jusqu'" + nextWord.toLowerCase();
          if (nextWord.toLowerCase() === 'à' || nextWord.toLowerCase() === 'a') {
            addToken(TokenType.Jusqua, word + "'" + nextWord);
            continue;
          }
          pos = startPos;
          col = saveCol;
        }
        addToken(TokenType.Identifier, word);
        continue;
      }

      const keywordType = KEYWORDS[lowerWord];
      if (keywordType !== undefined) {
        addToken(keywordType, word);
      } else {
        addToken(TokenType.Identifier, word);
      }
      continue;
    }

    if (/[0-9]/.test(ch)) {
      const startCol = col;
      let num = '';
      while (pos < code.length && /[0-9]/.test(code[pos])) {
        num += code[pos];
        pos++;
        col++;
      }
      if (code[pos] === '.' && pos + 1 < code.length && /[0-9]/.test(code[pos + 1])) {
        num += '.';
        pos++;
        col++;
        while (pos < code.length && /[0-9]/.test(code[pos])) {
          num += code[pos];
          pos++;
          col++;
        }
      }
      tokens.push({ type: TokenType.Number, value: num, line, col: startCol });
      continue;
    }

    tokens.push({ type: TokenType.Error, value: ch, line, col });
    pos++;
    col++;
  }

  addToken(TokenType.EOF, '');
  return tokens;
}

export function tokenizeLine(line: string, lineNumber: number): Token[] {
  const tokens: Token[] = [];
  let pos = 0;
  let col = 1;

  while (pos < line.length) {
    const ch = line[pos];

    if (ch === ' ' || ch === '\t') { pos++; col++; continue; }

    if (ch === '/' && line[pos + 1] === '/') break;

    if (ch === '{') {
      const end = line.indexOf('}', pos);
      break;
    }

    if (ch === '←') { tokens.push({ type: TokenType.Assign, value: '←', line: lineNumber, col }); pos++; col++; continue; }
    if (ch === '=' && line[pos + 1] === '=') { tokens.push({ type: TokenType.Equals, value: '==', line: lineNumber, col }); pos += 2; col += 2; continue; }
    if (ch === '!' && line[pos + 1] === '=') { tokens.push({ type: TokenType.NotEquals, value: '!=', line: lineNumber, col }); pos += 2; col += 2; continue; }
    if (ch === '<' && line[pos + 1] === '-') { tokens.push({ type: TokenType.Assign, value: '<-', line: lineNumber, col }); pos += 2; col += 2; continue; }
    if (ch === '<' && line[pos + 1] === '=') { tokens.push({ type: TokenType.LessEqual, value: '<=', line: lineNumber, col }); pos += 2; col += 2; continue; }
    if (ch === '>' && line[pos + 1] === '=') { tokens.push({ type: TokenType.GreaterEqual, value: '>=', line: lineNumber, col }); pos += 2; col += 2; continue; }
    if (ch === '=') { tokens.push({ type: TokenType.Assign, value: '=', line: lineNumber, col }); pos++; col++; continue; }
    if (ch === '+') { tokens.push({ type: TokenType.Plus, value: '+', line: lineNumber, col }); pos++; col++; continue; }
    if (ch === '-') { tokens.push({ type: TokenType.Minus, value: '-', line: lineNumber, col }); pos++; col++; continue; }
    if (ch === '*') { tokens.push({ type: TokenType.Multiply, value: '*', line: lineNumber, col }); pos++; col++; continue; }
    if (ch === '/') { tokens.push({ type: TokenType.Divide, value: '/', line: lineNumber, col }); pos++; col++; continue; }
    if (ch === '%') { tokens.push({ type: TokenType.Modulo, value: '%', line: lineNumber, col }); pos++; col++; continue; }
    if (ch === '<') { tokens.push({ type: TokenType.LessThan, value: '<', line: lineNumber, col }); pos++; col++; continue; }
    if (ch === '>') { tokens.push({ type: TokenType.GreaterThan, value: '>', line: lineNumber, col }); pos++; col++; continue; }
    if (ch === '(') { tokens.push({ type: TokenType.LParen, value: '(', line: lineNumber, col }); pos++; col++; continue; }
    if (ch === ')') { tokens.push({ type: TokenType.RParen, value: ')', line: lineNumber, col }); pos++; col++; continue; }
    if (ch === '[') { tokens.push({ type: TokenType.LBracket, value: '[', line: lineNumber, col }); pos++; col++; continue; }
    if (ch === ']') { tokens.push({ type: TokenType.RBracket, value: ']', line: lineNumber, col }); pos++; col++; continue; }
    if (ch === ':') { tokens.push({ type: TokenType.Colon, value: ':', line: lineNumber, col }); pos++; col++; continue; }
    if (ch === ',') { tokens.push({ type: TokenType.Comma, value: ',', line: lineNumber, col }); pos++; col++; continue; }
    if (ch === '"') {
      const startCol = col;
      pos++; col++;
      let str = '';
      while (pos < line.length && line[pos] !== '"') {
        str += line[pos];
        pos++;
        col++;
      }
      if (pos < line.length && line[pos] === '"') { pos++; col++; }
      tokens.push({ type: TokenType.String, value: str, line: lineNumber, col: startCol });
      continue;
    }

    if (/[a-zA-Z\u00C0-\u024F_]/.test(ch)) {
      const startCol = col;
      let word = '';
      while (pos < line.length && /[a-zA-Z\u00C0-\u024F_0-9]/.test(line[pos])) {
        word += line[pos];
        pos++;
        col++;
      }
      tokens.push({ type: TokenType.Identifier, value: word, line: lineNumber, col: startCol });
      continue;
    }

    if (/[0-9]/.test(ch)) {
      const startCol = col;
      let num = '';
      while (pos < line.length && /[0-9]/.test(line[pos])) {
        num += line[pos];
        pos++;
        col++;
      }
      if (line[pos] === '.' && pos + 1 < line.length && /[0-9]/.test(line[pos + 1])) {
        num += '.';
        pos++;
        col++;
        while (pos < line.length && /[0-9]/.test(line[pos])) {
          num += line[pos];
          pos++;
          col++;
        }
      }
      tokens.push({ type: TokenType.Number, value: num, line: lineNumber, col: startCol });
      continue;
    }

    tokens.push({ type: TokenType.Error, value: ch, line: lineNumber, col });
    pos++;
    col++;
  }

  return tokens;
}

export function tokensToString(tokens: Token[]): string {
  return tokens.map(t => {
    const typeStr = TokenType[t.type].padEnd(15);
    return `  Ln ${String(t.line).padStart(2)} Col ${String(t.col).padStart(2)}  ${typeStr}  "${t.value}"`;
  }).join('\n');
}

export function isKeyword(word: string): boolean {
  return KEYWORDS[word.toLowerCase()] !== undefined;
}
