"""Check one complete, unfiltered C9 Windows go test -json run. No writes or network."""
import argparse
import csv
import hashlib
import json
from collections import Counter
from pathlib import Path

ROOT = "github.com/jacketzc/Rainvora/"
SUITE = "e08caaf7b013acc82be84cbc462652aef405704b8d79f499277e22d7be412c39"
NO_TESTS = {ROOT + "internal/" + name for name in ("sshwire", "termtext")}
CONDITIONAL = {
    (ROOT + "build", "TestSetupFiles"),
    (ROOT + "internal/agentweb", "TestNativeBrowser"),
    (ROOT + "internal/agentdb", "TestWindowsResourceBaseline"),
    (ROOT + "internal/agentterm", "TestSSHPTY"),
    (ROOT + "internal/agentterm", "TestForegroundOpenSSH"),
}
CONDITIONAL.update((ROOT + "cmd/database-engine", "TestIsolatedServices/" + db)
                   for db in ("mysql", "mariadb", "postgresql"))


def require(condition, reason):
    if not condition:
        raise SystemExit(reason)


def verify(path):
    with Path(__file__).with_name("regressions.csv").open(encoding="utf-8-sig", newline="") as stream:
        rows = list(csv.DictReader(stream))
    refs = [(row["package"], row["test"]) for row in rows]
    require(len(rows) == 218 and len(set(refs)) == 182 and len({r["id"] for r in rows}) == 50,
            "Unexpected regression index")
    started, finished = set(), {}
    pending = Counter()
    counts = Counter()
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for line, raw in enumerate(stream, 1):
            digest.update(raw)
            try:
                event = json.loads(raw)
            except (ValueError, UnicodeError):
                raise SystemExit(f"Cannot read JSON on line {line}") from None
            require(isinstance(event, dict), f"Invalid record on line {line}")
            action = event.get("Action")
            if action in ("build-output", "output"):
                continue
            require(action in ("start", "run", "pause", "cont", "pass", "skip"),
                    f"Failure or unrecognized action on line {line}")
            pkg, test = event.get("Package"), event.get("Test", "")
            require(isinstance(pkg, str) and pkg and isinstance(test, str), f"Invalid identity on line {line}")
            key = pkg, test
            if action in ("start", "run"):
                require(key not in started and (action == "start") == (not test), f"Invalid start on line {line}")
                if test:
                    require((pkg, "") in started and (pkg, "") not in finished, f"Inactive package on line {line}")
                    pending[pkg] += 1
                started.add(key)
                continue
            require(key in started and key not in finished, f"Unpaired event on line {line}")
            if action in ("pause", "cont"):
                continue
            if test:
                pending[pkg] -= 1
                if action == "skip":
                    require(key in CONDITIONAL, f"Unexpected test skip on line {line}")
            else:
                require(not pending[pkg], f"Incomplete package on line {line}")
                require((action == "skip") == (pkg in NO_TESTS), f"Unexpected package outcome on line {line}")
            finished[key] = action
            counts[("package" if not test else "nested" if "/" in test else "test", action)] += 1
    require(started == set(finished), "Truncated run or incomplete tests")
    names = sorted(pkg + " " + test for pkg, test in finished if "/" not in test)
    require(hashlib.sha256("\n".join(names).encode()).hexdigest() == SUITE,
            "The packages or top-level tests differ from the C9 Windows suite")
    require(CONDITIONAL.issubset(finished), "Missing conditional tests")
    require(all(k in finished for k in refs), "Missing regression references")
    require(sum(counts["nested", a] for a in ("pass", "skip")) >= 2132, "Incomplete nested test coverage")
    skipped = sorted(pkg + "/" + t for pkg, t in CONDITIONAL if finished[pkg, t] == "skip")
    summary = {level: {a: counts[level, a] for a in ("pass", "skip")}
               for level in ("package", "test", "nested")}
    return {"sha256": digest.hexdigest(), "events": summary, "references": dict(Counter(finished[k] for k in refs)),
            "requires_separate_run": skipped}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("log", type=Path)
    result = verify(parser.parse_args().log)
    print(json.dumps(result, indent=2))
    print("Log structure and references verified. Check the command, source revision and separate runs independently.")
