# Six Sectors, One Shock

**Do Factor Models Survive a Pandemic? Evidence from Six U.S. Industries** · Santiago Rosario, Saba Akhavansadr, Kavan Shah
Regression Analysis (16:960:563), Project 10: Data Analysis Challenge, Rutgers University

**Read the website:** https://skavan18.github.io/six-factors-one-shock/

We test whether CAPM and the Fama–French 3- and 5-factor models keep their explanatory power and parameter stability
across 2020–2024, using rolling 60-month OLS, Newey–West HAC structural-break tests with Holm correction,
variance-inflation diagnostics, and a seven-model held-out comparison on six U.S. industries.

## Repository layout

| Path | What it is |
|---|---|
| `index.html`, `assets/` | The GitHub Pages blog post (static site, no build step) |
| `code/Updated_Reproducible_Analysis.py` | Full analysis pipeline |
| `data/` | Kenneth R. French Data Library inputs (12 industries, FF3, FF5) |
| `outputs/` | All 21 result tables, 20 figures, `environment.json`, `data_manifest.json` |
| `paper/Revised_Research_Draft.pdf` | The written paper with full appendix |

## Reproduce

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python code/Updated_Reproducible_Analysis.py   # run from the repository root
```

The script reads `data/*.csv` and writes tables and figures to `outputs/` (it will overwrite the committed copies with
identical numbers). Input checksums are recorded in `outputs/data_manifest.json`.

## Data

Kenneth R. French Data Library (CRSP-based): 12 Industry Portfolios (value-weighted, monthly), Fama–French 3 Factors, and
Fama–French 5 Factors (2×3). Sample: January 2010 – December 2024.

## License

Code: MIT. Data belongs to its original provider; please cite the French Data Library.
