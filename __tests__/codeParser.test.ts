import { describe, it, expect } from 'vitest';
import { parseCode, extractVariablesFromExpressionForParser } from '../lib/codeParser';

describe('Analyseur syntaxique', () => {
  it('analyse un algorithme valide minimal', () => {
    const code = `Algorithme Test
Variable : x : Entier
Debut
  x <- 42
  Ecrire(x)
Fin`;
    const parsed = parseCode(code);
    expect(parsed.isValid).toBe(true);
    expect(parsed.algorithmName).toBe('Test');
    expect(parsed.variables).toHaveProperty('x');
    expect(parsed.variables['x']).toBe('Entier');
    expect(parsed.errors).toHaveLength(0);

    const types = parsed.lines.map(l => l.type);
    expect(types).toEqual(['algorithm', 'variable', 'begin', 'assignment', 'output', 'end']);
  });

  it('analyse un algorithme avec constante', () => {
    const code = `Algorithme Test
Constant: PI: Reel <- 3.14
Variable : r : Reel
Debut
  r <- PI
  Ecrire(r)
Fin`;
    const parsed = parseCode(code);
    expect(parsed.isValid).toBe(true);
    expect(parsed.constants).toHaveProperty('PI');
    expect(parsed.constants['PI'].value).toBe('3.14');
    expect(parsed.constants['PI'].type).toBe('Reel');
    expect(parsed.variables).toHaveProperty('r');
  });

  it('signale une erreur quand Début est manquant', () => {
    const code = `Algorithme Test
Variable : x : Entier
  x <- 42
Fin`;
    const parsed = parseCode(code);
    expect(parsed.isValid).toBe(false);
    const missingDebut = parsed.structuredErrors.find(e => e.type === 'MISSING_DEBUT');
    expect(missingDebut).toBeDefined();
  });

  it('analyse une déclaration avec plusieurs variables', () => {
    const code = `Algorithme Test
Variable : x, y, z : Entier
Debut
  x <- 1
  y <- 2
  z <- 3
Fin`;
    const parsed = parseCode(code);
    expect(parsed.isValid).toBe(true);
    expect(parsed.variables).toHaveProperty('x');
    expect(parsed.variables).toHaveProperty('y');
    expect(parsed.variables).toHaveProperty('z');

    const varLine = parsed.lines.find(l => l.type === 'variable');
    expect(varLine).toBeDefined();
    expect(varLine!.variables).toEqual(['x', 'y', 'z']);
  });

  it('analyse Lire avec plusieurs variables', () => {
    const code = `Algorithme Test
Variable : x, y, z : Entier
Debut
  Lire(x, y, z)
Fin`;
    const parsed = parseCode(code);
    expect(parsed.isValid).toBe(true);
    const inputLine = parsed.lines.find(l => l.type === 'input');
    expect(inputLine).toBeDefined();
    expect(inputLine!.variables).toEqual(['x', 'y', 'z']);
  });

  it('analyse une structure Si/Sinon', () => {
    const code = `Algorithme Test
Variable : x : Entier
Debut
  Si x > 10 Alors
    x <- 1
  Sinon
    x <- 0
  Fin Si
Fin`;
    const parsed = parseCode(code);
    expect(parsed.isValid).toBe(true);
    const types = parsed.lines.map(l => l.type);
    expect(types).toEqual([
      'algorithm', 'variable', 'begin',
      'if', 'assignment', 'else', 'assignment', 'endif',
      'end',
    ]);
    const ifLine = parsed.lines.find(l => l.type === 'if');
    expect(ifLine?.condition).toBe('x>10');
  });

  it('analyse une boucle Pour', () => {
    const code = `Algorithme Test
Variable : i : Entier
Debut
  Pour i allant de 1 a 5 FAIRE
    Ecrire(i)
  Fin Pour
Fin`;
    const parsed = parseCode(code);
    expect(parsed.isValid).toBe(true);
    const forLine = parsed.lines.find(l => l.type === 'for');
    expect(forLine).toBeDefined();
    expect(forLine!.variable).toBe('i');
    expect(forLine!.forStart).toBe('1');
    expect(forLine!.forEnd).toBe('5');
    const types = parsed.lines.map(l => l.type);
    expect(types).toContain('for');
    expect(types).toContain('endfor');
  });

  it('analyse une déclaration de tableau', () => {
    const code = `Algorithme Test
Variable : arr : Tableau[5] Entier
Debut
  arr[0] <- 10
Fin`;
    const parsed = parseCode(code);
    expect(parsed.isValid).toBe(true);
    expect(parsed.variables).toHaveProperty('arr');
    expect(parsed.variables['arr']).toContain('Tableau');
  });

  it('extrait les variables d\'une expression', () => {
    const vars = extractVariablesFromExpressionForParser('x + y * 2');
    expect(vars).toContain('x');
    expect(vars).toContain('y');
    expect(vars).not.toContain('2');
  });
});
