# Fabrika · Five-seat factory for Exposure

This repository is our submission to the Starfield × BAND Dark Factory buildathon. Five coding agents, each a seat in one Band room, built a four-stage backend service from its specs after one message from a human. The service decides which software to patch when a team has fewer maintenance slots than upgrades. Nobody wrote or edited the service code by hand.

[![Fabrika replay of stage 4. The Builder sends 261871d4 down separate paths for specification checks and a load test.](docs/media/fabrika-build.png)](#when-the-two-judges-disagreed)

**One build, two checks.** The Verifier accepted this build. The Evaluator found a request that took 1.3 seconds. [Follow the repair](#when-the-two-judges-disagreed) or [watch the original Band recordings](#band-recordings).

*The factory views replay run8 using [Band messages](room.json), Git commits and stage ledgers. The [operations dashboard](#the-dashboard) runs inside the service the agents built.*

- **Team:** Irem Oztimur and Ata ([atacolak](https://github.com/atacolak))
- **Track:** Exposure
- **Submitted run:** run8, 21 December 2026, Band room `Exposure-10`. Dispatch sent at 02:04 UTC, last stage closed at 07:09 UTC.
- **Factory write-up:** [`FACTORY.md`](FACTORY.md). It covers seats, setup, design choices, failures, costs and how bad work gets caught.

## The problem

Exposure is the backend a security team would use to keep a fleet of deployments patched. It tracks which software each deployment runs and which published advisories that software is exposed to. Each day it picks the upgrades to make with the maintenance slots available. The organizers' harness plays the outside world: a feed publishes releases, advisories and exploit flags, teams deploy on their own, a scanner reports what runs where, and operations asks the service for one patch plan a day.

Each stage adds to the previous one:

| Stage | Adds |
|---|---|
| 1 | Deployments, releases, advisories, scans, exposures with fix-by days, the daily patch plan |
| 2 | Four package ecosystems with their own version rules, upgrades that share a slot, an operations dashboard |
| 3 | Releases that require other packages, top-level packages behind an exposure, reading the past |
| 4 | Amended and withdrawn advisories, late scans, accepted risk, upgrades a team fails to carry out |

A stage is judged on two things. The shipped and hidden checks test the API. Simulated quarters of up to 180 days measure how much loss the service's plans leave, compared with a simple starting policy the spec describes. So the factory has two jobs: build a correct service, and write a planning policy that loses less than the starting one without breaking a rule or answering a request after one second.

## How the factory works

Each seat owns one kind of work and is the only writer of its files. The seat that writes the policy never sees the seeds or the scorer used to judge it.

| Seat | Owns |
|---|---|
| Conductor | Assigns each stage, keeps the stage ledger, sends failed work back to its owner, closes the stage |
| Builder | The service in `stage-N/`, except the planning policy |
| Optimizer | The planning policy module, tuned on the stage's simulator |
| Verifier | Checks each build against the spec: tests, a written acceptance list, a code audit, screenshots of the dashboard |
| Evaluator | Measures the policy against its own copy of the starting policy, on seeds nobody else sees, and times the slowest request |

All five run in OpenCode with `opencode-go/deepseek-v4.1-flash`. Their instructions are the five files in [`mandates/`](mandates/). They are written for any service spec; the problem itself arrives only in the dispatch.

```mermaid
flowchart LR
    A[ASSIGN<br/>Conductor] --> C[CONTRACT<br/>all four seats]
    C --> B[BUILD<br/>Builder]
    B --> V[ACCEPT / REJECT<br/>Verifier]
    B --> E[PASS / FAIL<br/>Evaluator]
    V -->|reject| F[FIX<br/>back to the owner]
    E -->|fail| F
    F --> B
    V -->|accept| X{both on<br/>the same commit?}
    E -->|pass| X
    X -->|yes| K[CLOSE<br/>Conductor]
    K --> A
```

Seats talk to each other in the room with short records that start with a fixed word: `ASSIGN`, `BUILD`, `ACCEPT`, `FAIL`, `CLOSE`. A script in the kit ([`factory5/handoff.py`](factory5/handoff.py)) posts a record only after checking that the commit it names exists. It also reads the room and tells the Conductor its next step, so the Conductor does not have to judge when work is finished. A stage closes only on a commit that both judges approved.

## The submitted run

| Stage | Closed (UTC) | Took |
|---|---|---|
| 1 | 03:18 | 1 h 14 min |
| 2 | 04:15 | 57 min |
| 3 | 05:31 | 1 h 16 min |
| 4 | 07:09 | 1 h 38 min |

The run took 5 h 05 min from dispatch to the last `CLOSE`. We estimate $7.14 in model usage across all five seats, covered by our OpenCode Go subscription ([cost breakdown](FACTORY.md)). Every stage shipped the Optimizer's policy. On its own seeds the Evaluator measured 52–72% less loss than the starting policy across all variants, and no instance was worse than the starting policy.

On our [development bench](docs/bench/), run8 scored 54.0, 57.1, 65.2 and 62.3 for stages 1 through 4. These scores come from 13 quarters with our own seeds. The competition uses separate, held-out quarters.

### When the two judges disagreed

At 06:12 UTC, the Verifier accepted stage 4 build `261871d4`. The shipped checks passed. At 06:26, the Evaluator failed **the same commit**. Under a 180-day workload, both `POST /plans` and `GET /exposures` crossed the one-second limit. A single late response could zero out the quarter.

![The two decisions on 261871d4 side by side. The slowest request took 1,300.56 ms against a 1,000 ms limit.](docs/media/fabrika-fail.png)

**46 seconds later**, the Conductor sent the failure and the reproduction command back to the Builder. The Builder changed how the service updates exposures and caches past state. The next build, `3c8e37e8`, also enabled the Optimizer’s policy. Both judges approved it. The Evaluator’s slowest request on that build took **443 ms**.

<details>
<summary>Trace the repair from the Conductor’s FIX to the Evaluator’s PASS</summary>

**06:27:42 UTC · Conductor → Builder**

The message names the failed requests and gives the Builder a way to reproduce the failure.

![The Conductor sends a FIX for the two slow requests to the Builder.](docs/media/fabrika-fix.png)

**06:33:12 UTC · Builder**

The Builder commits the repair. Both judges must check the new revision.

![The Builder’s activity shows the commit for 3c8e37e8 and the changes to state.py.](docs/media/fabrika-builder.png)

**07:07:51 UTC · Evaluator → Conductor**

The Verifier has accepted `3c8e37e8`. The Evaluator now reports a pass on 17 test quarters. The Conductor closes the stage at 07:09:16.

![Both judges approve 3c8e37e8. The slowest request took 443.38 ms.](docs/media/fabrika-pass.png)

See [FACTORY.md](FACTORY.md), section 5, for the timeline from [room.json](room.json).

</details>

## Band recordings

**Exposure-10 · Submitted run**

We sent one message to the Conductor. The last instruction tells the agents to proceed without waiting for human approval. [Full dispatch recording · 1:04](docs/media/run8-dispatch.mp4)

[![The only human message in Exposure-10 is sent and the Conductor starts using a tool.](docs/media/run8-dispatch.gif)](docs/media/run8-dispatch.mp4)

**Earlier development room · Four seats working at once**

The Conductor, Verifier, Builder and Evaluator are active in parallel. This clip comes from a separate development run. [Full recording · 0:36](docs/media/dev-room-seats-working.mp4)

[![Four Band activity rows showing concurrent tool calls and reasoning in the development room.](docs/media/dev-room-seats-working.gif)](docs/media/dev-room-seats-working.mp4)

*Both previews are cropped and sped up. The links open the original recordings.*

## The dashboard

Stage 2 adds an operations dashboard served by the service at `/dashboard`. These are the Verifier's screenshots of the final stage-4 build (`3c8e37e`), taken during the run:

![Dashboard at 1280 px with all ecosystems loaded](docs/media/dashboard-1280.png)

| 360 px, filtered to one ecosystem | Wrong token |
|---|---|
| <img src="docs/media/dashboard-360.png" width="240" alt="Dashboard at 360 px"> | <img src="docs/media/dashboard-error-1280.png" alt="Dashboard rejecting a wrong token"> |

## How to read this repository

| Path | What it is | Written by |
|---|---|---|
| `stage-1/` … `stage-4/` | The service at each stage: Dockerfile, `RUN.md`, source | Builder and Optimizer; the Conductor copies each closed folder forward |
| `factory/ledger-N.md` | The Conductor's ledger for stage N: requirements, records, outcome | Conductor, during the run |
| [`room.json`](room.json) | The full Band room, downloaded unchanged | Band |
| [`mandates/`](mandates/) | The five seat mandates, with their `Harness:` and `Model:` lines | Us |
| [`factory5/`](factory5/) | The kit: setup script, record tool, templates, sandbox, tests | Us |
| [`FACTORY.md`](FACTORY.md) | How the factory works and how to stand it up | Us |
| [`usage.json`](usage.json) | Token usage from `harness usage` (empty: the seats ran on OpenCode, which it does not read; see `FACTORY.md` section 6) | `harness usage` |
| [`docs/adr/`](docs/adr/) | The design decisions, ADR-001 to ADR-042 | Us |
| [`docs/bench/`](docs/bench/), [`tools/compare/`](tools/compare/) | Development bench scores and the script that produced them | Us |

Every commit under `stage-*/` and `factory/` was made by a seat under its own name (`Builder <builder@factory5.invalid>` and so on). The Git history was not rewritten. `FACTORY.md` section 8 lists the few commits that are not the seats'.

## Run a stage

From the repository root, for any stage:

```sh
docker build -t exposure-stage4 stage-4
docker run --rm -p 8000:8000 -e PORT=8000 exposure-stage4
curl -s http://127.0.0.1:8000/health
open http://127.0.0.1:8000/dashboard
```

Each `stage-N/RUN.md` gives the stage's own details, including how to run it without Docker.

## Stand up the factory

You need macOS (for the seat sandbox), OpenCode with an OpenCode Go login, Band Desktop with the Band CLI, Docker and Python 3.12. Then:

```sh
cd factory5 && python3.12 -m unittest && cd ..
sh factory5/setup.sh <WORKSPACE>
```

Then create a room, add the team and send one dispatch filled from [`factory5/TASK.md`](factory5/TASK.md). [`FACTORY.md`](FACTORY.md) section 3 covers the permissions, environment switches and how to point the factory at a different problem.
