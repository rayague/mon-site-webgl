// Ce script affiche l'état des branches distantes par rapport à origin/dev.
// Il est lancé par la commande "npm run branches".
// Une branche avec 0 commit d'avance est déjà contenue dans dev.

import { execFileSync } from "node:child_process";

const REMOTE = "origin";
const BASE = "origin/dev";

const run = (cmd, args) =>
  execFileSync(cmd, args, { encoding: "utf8" });

const fail = (message) => {
  console.error(message);
  process.exit(1);
};

try {
  execFileSync("git", ["--version"], { stdio: "ignore" });
} catch {
  fail("Git n'est pas installé.");
}

console.log("Mise à jour des branches distantes...");
try {
  run("git", ["fetch", REMOTE, "--prune"]);
} catch {
  fail("Impossible de récupérer les branches depuis GitHub.");
}

const baseSha = run("git", ["rev-parse", "--short", BASE]).trim();
const refs = run("git", [
  "for-each-ref",
  "--format=%(refname:short)",
  `refs/remotes/${REMOTE}`
]).trim().split(/\r?\n/).filter(Boolean);

const branches = refs
  .filter((ref) => ref !== REMOTE && ref !== `${REMOTE}/HEAD` && ref !== BASE)
  .sort();

const rows = branches.map((branch) => {
  const [behindText, aheadText] = run("git", [
    "rev-list", "--left-right", "--count", `${BASE}...${branch}`
  ]).trim().split(/\s+/);

  const behind = Number(behindText);
  const ahead = Number(aheadText);

  let status;
  if (ahead === 0 && behind === 0) status = "à jour";
  else if (ahead === 0) status = `fusionnée (retard ${behind})`;
  else if (behind === 0) status = `non fusionnée (avance ${ahead})`;
  else status = `non fusionnée (avance ${ahead}, retard ${behind})`;

  return { branch, ahead, behind, status };
});

const nameWidth = Math.max(7, ...rows.map((row) => row.branch.length));
const statusWidth = Math.max(5, ...rows.map((row) => row.status.length));

console.log(`Référence : ${BASE} (${baseSha})`);
console.log(
  `${"Branche".padEnd(nameWidth)}  ${"Avance".padStart(6)}  ${"Retard".padStart(6)}  ${"État".padEnd(statusWidth)}`
);
console.log(
  `${"-".repeat(nameWidth)}  ${"-".repeat(6)}  ${"-".repeat(6)}  ${"-".repeat(statusWidth)}`
);

for (const row of rows) {
  console.log(
    `${row.branch.padEnd(nameWidth)}  ${String(row.ahead).padStart(6)}  ${String(row.behind).padStart(6)}  ${row.status.padEnd(statusWidth)}`
  );
}

const notContained = rows.filter((row) => row.ahead > 0);

console.log("");
if (notContained.length > 0) {
  console.log(`${notContained.length} branche(s) avec des commits absents de ${BASE}.`);
} else {
  console.log(`Toutes les branches sont contenues dans ${BASE}.`);
}
