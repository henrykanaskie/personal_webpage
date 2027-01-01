"""Solves 200 random drawers with the published solver, for test/capmatch.test.mjs.

    git clone https://github.com/henrykanaskie/Cap_Match_Net
    pip install ortools==9.14.6206 numpy
    python scripts/cap-match/cases.py Cap_Match_Net

Each case is solved twice: by match.py exactly as published, and with its two
accidental limits lifted, which is what the demo on the site does. The parts are
made up; none of this is lab data. Writes test/fixtures/capmatch.json.
"""
import contextlib, io, json, pathlib, random, sys
sys.path.insert(0, sys.argv[1])
from match import CapMatch

DECADE = [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2]
VALUES = [round(v * 10**k, 2) for k in range(3) for v in DECADE] + [1000]


class Lifted(CapMatch):
    def __init__(self, *args):
        super().__init__(*args)
        self.limit = 10**15

    def cap_setup(self):
        super().cap_setup()
        self.max_sum = 4 * max(self.capacitors)


def solve(kind, drawer, target, error):
    net = kind(drawer, target, error)
    net.solver.parameters.num_workers = 4
    net.build_network()
    with contextlib.redirect_stdout(io.StringIO()):
        net.solve()
    name = net.solver.StatusName(net.status)
    if name == "INFEASIBLE":
        return None
    assert name == "OPTIMAL", name
    return {"score": round(net.solver.ObjectiveValue()), "parts": [net.solver.Value(v) / net.sf for v in (net.cap_a, net.cap_b, net.cap_c, net.cap_d)]}


rng = random.Random(20261231)
cases = []
for _ in range(200):
    drawer = sorted(rng.sample(VALUES, rng.randint(2, 12)))
    target = round(rng.uniform(1, 300), 2)
    error = rng.choice([0.05, 0.25, 0.5, 1, 3, 5])
    cases.append({"drawer": drawer, "target": target, "error": error, "published": solve(CapMatch, drawer, target, error), "lifted": solve(Lifted, drawer, target, error)})
out = pathlib.Path(__file__).parents[2] / "test/fixtures/capmatch.json"
out.write_text("[\n" + ",\n".join(json.dumps(c) for c in cases) + "\n]\n")
print(len(cases), "cases;", sum(c["published"] is None for c in cases), "the published solver can't answer;", sum(c["published"] != None and c["published"]["score"] != c["lifted"]["score"] for c in cases), "where lifting the limits finds better")
