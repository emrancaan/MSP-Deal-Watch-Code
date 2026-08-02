#!/usr/bin/env node
/**
 * MSP Deal Watch project validator v2.3
 * Uses Acorn for proper JavaScript parsing, including regular expressions,
 * template literals, comments, and nested function scopes.
 */

const fs = require("fs");
const path = require("path");
const acorn = require("acorn");

const root = process.cwd();

const REQUIRED_MODULES = [
  "00_Config.gs",
  "01_Menu_Installer.gs",
  "02_Gmail.gs",
  "03_Pipeline.gs",
  "04_Scoring.gs",
  "05_Drive.gs",
  "06_Dashboard.gs",
  "07_Drafts.gs",
  "08_Utilities.gs",
  "09_Logging_Settings.gs",
  "15_DealRepository.gs",
  "17_Scoring100.gs",
  "39_WorkflowOrchestrator.gs",
  "51_DependencyCheck.gs",
  "52_PublicCommands.gs"
];

const REQUIRED_FUNCTIONS = [
  "onOpen",
  "installDealWatchAutomationV2",
  "runDealWatchV2",
  "syncDealWatchGmail",
  "recalculateAllDealScores",
  "refreshDealWatchDashboard",
  "flagPossibleDuplicates",
  "checkSprint3DependenciesS456_",
  "runMSPDealWatchSystemCheck",
  "runMSPDealWatchSmokeTests"
];

function validateJsonFile(file, requiredFields = []) {
  const fullPath = path.join(root, file);

  if (!fs.existsSync(fullPath)) {
    return { ok: false, error: `Missing ${file}` };
  }

  try {
    const parsed = JSON.parse(fs.readFileSync(fullPath, "utf8"));
    const missing = requiredFields.filter(field => !parsed[field]);

    if (missing.length) {
      return {
        ok: false,
        error: `${file} is missing: ${missing.join(", ")}`
      };
    }

    return { ok: true, value: parsed };
  } catch (error) {
    return { ok: false, error: `Invalid ${file}: ${error.message}` };
  }
}

function addPatternNames(pattern, kind, file, output) {
  if (!pattern) return;

  if (pattern.type === "Identifier") {
    output.push({ kind, name: pattern.name, file });
    return;
  }

  if (pattern.type === "ObjectPattern") {
    pattern.properties.forEach(property => {
      if (property.type === "Property") {
        addPatternNames(property.value, kind, file, output);
      } else if (property.type === "RestElement") {
        addPatternNames(property.argument, kind, file, output);
      }
    });
    return;
  }

  if (pattern.type === "ArrayPattern") {
    pattern.elements.forEach(element =>
      addPatternNames(element, kind, file, output)
    );
    return;
  }

  if (pattern.type === "AssignmentPattern") {
    addPatternNames(pattern.left, kind, file, output);
    return;
  }

  if (pattern.type === "RestElement") {
    addPatternNames(pattern.argument, kind, file, output);
  }
}

function parseTopLevelDeclarations(file) {
  const source = fs.readFileSync(path.join(root, file), "utf8");
  const ast = acorn.parse(source, {
    ecmaVersion: "latest",
    sourceType: "script",
    allowHashBang: true,
    locations: true
  });

  const declarations = [];

  for (const node of ast.body) {
    if (node.type === "FunctionDeclaration" && node.id) {
      declarations.push({
        kind: "function",
        name: node.id.name,
        file,
        line: node.loc.start.line
      });
      continue;
    }

    if (node.type === "VariableDeclaration") {
      for (const declaration of node.declarations) {
        const names = [];
        addPatternNames(declaration.id, node.kind, file, names);
        names.forEach(item => {
          declarations.push({
            ...item,
            line: node.loc.start.line
          });
        });
      }
    }
  }

  return declarations;
}

const gsFiles = fs.readdirSync(root)
  .filter(file => file.endsWith(".gs"))
  .sort();

let failed = false;

if (!gsFiles.length) {
  console.error("ERROR: No .gs files found.");
  process.exit(1);
}

const missingModules = REQUIRED_MODULES.filter(
  file => !fs.existsSync(path.join(root, file))
);

if (missingModules.length) {
  failed = true;
  console.error("\nMissing module files:");
  missingModules.forEach(file => console.error(`  - ${file}`));
}

const allDeclarations = [];

for (const file of gsFiles) {
  try {
    allDeclarations.push(...parseTopLevelDeclarations(file));
  } catch (error) {
    failed = true;
    const location = error.loc
      ? ` at line ${error.loc.line}, column ${error.loc.column}`
      : "";
    console.error(`\nCould not parse ${file}${location}: ${error.message}`);
  }
}

const symbols = new Map();

for (const declaration of allDeclarations) {
  const category = declaration.kind === "function" ? "function" : "variable";
  const key = `${category}:${declaration.name}`;

  if (!symbols.has(key)) symbols.set(key, []);
  symbols.get(key).push(declaration);
}

const duplicates = [...symbols.entries()]
  .filter(([, declarations]) => declarations.length > 1);

if (duplicates.length) {
  failed = true;
  console.error("\nDuplicate top-level declarations:");

  for (const [key, declarations] of duplicates) {
    console.error(`  - ${key.replace(":", " ")}:`);
    declarations.forEach(item =>
      console.error(`      ${item.file}:${item.line}`)
    );
  }
}

const functions = new Set(
  allDeclarations
    .filter(item => item.kind === "function")
    .map(item => item.name)
);

const missingFunctions = REQUIRED_FUNCTIONS.filter(
  name => !functions.has(name)
);

if (missingFunctions.length) {
  failed = true;
  console.error("\nMissing required functions:");
  missingFunctions.forEach(name => console.error(`  - ${name}`));
}

if (!fs.existsSync(path.join(root, ".clasp.json"))) {
  console.warn("\nWARNING: .clasp.json is not present; deployment commands are unavailable.");
} else {
  const claspResult = validateJsonFile(".clasp.json", ["scriptId"]);
  if (!claspResult.ok) {
    failed = true;
    console.error(`\n${claspResult.error}`);
  } else if (
    String(claspResult.value.scriptId).includes("PASTE_") ||
    String(claspResult.value.scriptId).trim().length < 20
  ) {
    failed = true;
    console.error("\n.clasp.json does not contain a plausible Script ID.");
  }
}

const manifestResult = validateJsonFile("appsscript.json");

if (!manifestResult.ok) {
  failed = true;
  console.error(`\n${manifestResult.error}`);
} else {
  if (!manifestResult.value.timeZone) {
    console.warn("\nWARNING: appsscript.json does not define timeZone.");
  }

  if (!manifestResult.value.runtimeVersion) {
    console.warn("WARNING: appsscript.json does not define runtimeVersion.");
  }
}

if (failed) {
  console.error("\nValidation failed.");
  process.exit(1);
}

console.log("\nValidation passed.");
console.log(`Apps Script modules: ${gsFiles.length}`);
console.log(
  `Top-level functions: ${
    allDeclarations.filter(item => item.kind === "function").length
  }`
);
console.log(
  `Top-level variables: ${
    allDeclarations.filter(item => item.kind !== "function").length
  }`
);
console.log("No duplicate top-level declarations found.");
