# Life of Neuron

An artificial-life sandbox testing whether simple chemical rules produce neural-like structure beyond random wiring.

**Status: work in progress.**

## Run it
- Open `index.html` in a browser. No installation is needed.
- `life-of-neuron-info.html` explains the rules.
- `life-of-neuron-report.html` turns an exported JSON file into a report.
- Settings go in the address: `?seed=7`, `&bonds=1` (inherit bonds), `&bonus=1` (reward complexity).
- Batch runs (Node.js): `node batch.js --seeds 10 --ticks 100000`. This writes `runs.csv` and `generations.csv`.

## Pilot result
10 seeds per condition, 100,000 ticks. Percentage of checks showing each feature (real wiring / random wiring):

| Feature | Genome only | Inherited bonds |
|---|---|---|
| Signal path | 0.00 / 0.00 | 0.00 / 0.00 |
| Feedback loop | 0.88 / 1.64 | 2.98 / 2.32 |
| Motor unit | 0.34 / 0.36 | 2.19 / 2.19 |
| Interneuron | 0.00 / 0.10 | 1.40 / 1.20 |
| Central hub | 0.33 / 0.50 | 1.05 / 0.97 |

No feature was consistently more common than in random wiring. Raw data is in `results/`.

## Limits
- Short runs and rare features: small or late effects are not ruled out.
- The baseline rewires connections but keeps each unit's activity history.
- Motor units, directional sensing, the reward rule and feature thresholds are designed by hand.
- All bonds are excitatory, and there is no refractory period.
- The reward rule searches the whole network, so it is not a local synaptic rule.
