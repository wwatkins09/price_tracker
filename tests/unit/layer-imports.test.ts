import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import * as ts from "typescript";
import { describe, expect, it } from "vitest";

const projectRoot = path.resolve(import.meta.dirname, "../..");

const layers = [
  { directory: "src/domain", allowed: ["src/domain"] },
  {
    directory: "src/application",
    allowed: ["src/domain", "src/application"],
  },
] as const;

type Source = { path: string; text: string };

function scriptKind(fileName: string): ts.ScriptKind {
  return fileName.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
}

function moduleSpecifiers(file: Source): string[] {
  const source = ts.createSourceFile(
    file.path,
    file.text,
    ts.ScriptTarget.Latest,
    true,
    scriptKind(file.path),
  );
  const specifiers: string[] = [];

  function add(specifier: ts.Expression | undefined) {
    if (!specifier) {
      return;
    }
    if (
      ts.isStringLiteral(specifier) ||
      ts.isNoSubstitutionTemplateLiteral(specifier)
    ) {
      specifiers.push(specifier.text);
      return;
    }
    throw new Error(
      `${file.path} has a module import that is not a string literal`,
    );
  }

  function visit(node: ts.Node) {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      add(node.moduleSpecifier);
    } else if (
      ts.isImportEqualsDeclaration(node) &&
      ts.isExternalModuleReference(node.moduleReference)
    ) {
      add(node.moduleReference.expression);
    } else if (
      ts.isCallExpression(node) &&
      node.expression.kind === ts.SyntaxKind.ImportKeyword
    ) {
      add(node.arguments[0]);
    } else if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === "require"
    ) {
      add(node.arguments[0]);
    }
    ts.forEachChild(node, visit);
  }

  visit(source);
  return specifiers;
}

function isInside(resolved: string, allowedRoot: string): boolean {
  return resolved === allowedRoot || resolved.startsWith(`${allowedRoot}/`);
}

function violation(
  filePath: string,
  specifier: string,
  allowed: readonly string[],
  root: string,
): string | null {
  let resolved: string;
  if (specifier.startsWith(".")) {
    resolved = path.relative(
      root,
      path.resolve(path.dirname(filePath), specifier),
    );
  } else if (specifier.startsWith("@/")) {
    resolved = path.join("src", specifier.slice(2));
  } else {
    return `${path.relative(root, filePath)} imports "${specifier}"`;
  }

  const normalized = resolved.split(path.sep).join("/");
  if (allowed.some((allowedRoot) => isInside(normalized, allowedRoot))) {
    return null;
  }
  return `${path.relative(root, filePath)} imports "${specifier}"`;
}

function forbiddenImports(
  files: Source[],
  allowed: readonly string[],
  root: string,
): string[] {
  return files.flatMap((file) =>
    moduleSpecifiers(file).flatMap((specifier) => {
      const message = violation(file.path, specifier, allowed, root);
      return message ? [message] : [];
    }),
  );
}

function typescriptFiles(directory: string): string[] {
  const entries = readdirSync(directory, { withFileTypes: true });
  return entries.flatMap((entry) => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      return typescriptFiles(fullPath);
    }
    return entry.isFile() && /\.tsx?$/.test(entry.name) ? [fullPath] : [];
  });
}

describe("ADR 0002 layer imports", () => {
  const root = "/repo";

  it("allows a domain file to import another domain file", () => {
    const files = [
      {
        path: "/repo/src/domain/drop.ts",
        text: 'import { price } from "./price";\nexport { price } from "@/domain/price";\n',
      },
    ];
    expect(forbiddenImports(files, ["src/domain"], root)).toEqual([]);
  });

  it("rejects a domain import from the application layer, React, or the database", () => {
    const files = [
      {
        path: "/repo/src/domain/drop.ts",
        text: [
          'import { checkPrices } from "../application/check-prices";',
          'import React from "react";',
          'import { db } from "@/infrastructure/db";',
        ].join("\n"),
      },
    ];
    expect(forbiddenImports(files, ["src/domain"], root)).toEqual([
      'src/domain/drop.ts imports "../application/check-prices"',
      'src/domain/drop.ts imports "react"',
      'src/domain/drop.ts imports "@/infrastructure/db"',
    ]);
  });

  it("allows an application file to import the domain and its own layer", () => {
    const files = [
      {
        path: "/repo/src/application/check-prices.ts",
        text: 'import { drop } from "@/domain/drop";\nimport { ports } from "./ports";\n',
      },
    ];
    expect(
      forbiddenImports(files, ["src/domain", "src/application"], root),
    ).toEqual([]);
  });

  it("rejects an application import from infrastructure, Next.js, or a dynamic expression", () => {
    const files = [
      {
        path: "/repo/src/application/check-prices.ts",
        text: 'import { readPage } from "@/infrastructure/http";\nimport { cookies } from "next/headers";\n',
      },
    ];
    expect(
      forbiddenImports(files, ["src/domain", "src/application"], root),
    ).toEqual([
      'src/application/check-prices.ts imports "@/infrastructure/http"',
      'src/application/check-prices.ts imports "next/headers"',
    ]);
    expect(() =>
      moduleSpecifiers({
        path: "/repo/src/application/check-prices.ts",
        text: "const page = await import(source);",
      }),
    ).toThrow("not a string literal");
  });

  it("finds no imports outside the allowed roots in this repo", () => {
    const violations = layers.flatMap(({ directory, allowed }) => {
      const files = typescriptFiles(path.join(projectRoot, directory)).map(
        (filePath) => ({
          path: filePath,
          text: readFileSync(filePath, "utf8"),
        }),
      );
      return forbiddenImports(files, allowed, projectRoot);
    });
    expect(violations).toEqual([]);
  });
});
