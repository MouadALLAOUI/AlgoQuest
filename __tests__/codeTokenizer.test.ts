import { describe, it, expect } from 'vitest';
import { tokenize, tokenizeLine, TokenType } from '../lib/codeTokenizer';

describe('Tokeniseur', () => {
  it('tokenise un algorithme complet', () => {
    const code = `Algorithme Test
Variable : x : Entier
Debut
  x <- 42
  Ecrire(x)
Fin`;
    const tokens = tokenize(code);
    const types = tokens.map(t => ({ type: TokenType[t.type], value: t.value }));

    expect(types[0]).toEqual({ type: 'Algorithme', value: 'Algorithme' });
    expect(types[1]).toEqual({ type: 'Identifier', value: 'Test' });
    expect(types[2]).toEqual({ type: 'Newline', value: '\n' });

    const variableIdx = types.findIndex(t => t.type === 'Variable');
    expect(types[variableIdx]).toEqual({ type: 'Variable', value: 'Variable' });
    expect(types[variableIdx + 1]).toEqual({ type: 'Colon', value: ':' });
    expect(types[variableIdx + 2]).toEqual({ type: 'Identifier', value: 'x' });
    expect(types[variableIdx + 3]).toEqual({ type: 'Colon', value: ':' });
    expect(types[variableIdx + 4]).toEqual({ type: 'Entier', value: 'Entier' });

    const debutIdx = types.findIndex(t => t.type === 'Debut');
    expect(types[debutIdx]).toEqual({ type: 'Debut', value: 'Debut' });

    const assignIdx = types.findIndex(t => t.type === 'Assign');
    expect(types[assignIdx - 1]).toEqual({ type: 'Identifier', value: 'x' });
    expect(types[assignIdx]).toEqual({ type: 'Assign', value: '<-' });
    expect(types[assignIdx + 1]).toEqual({ type: 'Number', value: '42' });

    const ecrireIdx = types.findIndex(t => t.type === 'Ecrire');
    expect(types[ecrireIdx]).toEqual({ type: 'Ecrire', value: 'Ecrire' });
    expect(types[ecrireIdx + 1]).toEqual({ type: 'LParen', value: '(' });
    expect(types[ecrireIdx + 2]).toEqual({ type: 'Identifier', value: 'x' });
    expect(types[ecrireIdx + 3]).toEqual({ type: 'RParen', value: ')' });

    const finIdx = types.findIndex(t => t.type === 'Fin');
    expect(types[finIdx].type).toBe('Fin');

    expect(types[types.length - 1]).toEqual({ type: 'EOF', value: '' });
  });

  it('tokenise Lire avec plusieurs variables', () => {
    const tokens = tokenize('Lire(x, y, z)');
    const types = tokens.map(t => TokenType[t.type]);
    expect(types).toEqual([
      'Lire', 'LParen', 'Identifier', 'Comma',
      'Identifier', 'Comma', 'Identifier', 'RParen',
      'EOF',
    ]);
    expect(tokens[2].value).toBe('x');
    expect(tokens[4].value).toBe('y');
    expect(tokens[6].value).toBe('z');
  });

  it('tokenise Si x > 10 Alors', () => {
    const tokens = tokenize('Si x > 10 Alors');
    const types = tokens.map(t => TokenType[t.type]);
    expect(types).toEqual([
      'Si', 'Identifier', 'GreaterThan', 'Number', 'Alors',
      'EOF',
    ]);
  });

  it('tokenise une ligne avec tokenizeLine', () => {
    const tokens = tokenizeLine('x <- 42', 1);
    const types = tokens.map(t => TokenType[t.type]);
    expect(types).toEqual(['Identifier', 'Assign', 'Number']);
    expect(tokens[0].value).toBe('x');
    expect(tokens[1].value).toBe('<-');
    expect(tokens[2].value).toBe('42');
  });

  it('ignore les commentaires //', () => {
    const tokens = tokenize('x <- 1 // ceci est un commentaire\ny <- 2');
    const types = tokens.map(t => ({ type: TokenType[t.type], value: t.value }));
    expect(types).toContainEqual({ type: 'Identifier', value: 'x' });
    expect(types).toContainEqual({ type: 'Identifier', value: 'y' });
    const commentToken = tokens.find(t => t.value === '// ceci est un commentaire');
    expect(commentToken).toBeUndefined();
  });

  it('tokenise une chaîne de caractères', () => {
    const tokens = tokenize('msg <- "bonjour"');
    const types = tokens.map(t => TokenType[t.type]);
    expect(types).toEqual(['Identifier', 'Assign', 'String', 'EOF']);
    expect(tokens[2].value).toBe('bonjour');
  });

  it('tokenise un nombre décimal', () => {
    const tokens = tokenize('3.14');
    expect(tokens[0].type).toBe(TokenType.Number);
    expect(tokens[0].value).toBe('3.14');
  });

  it('produit une erreur pour un caractère invalide', () => {
    const tokens = tokenize('@');
    expect(tokens[0].type).toBe(TokenType.Error);
    expect(tokens[0].value).toBe('@');
  });
});
