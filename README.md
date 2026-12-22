<p align="center">
  <img src="raccoon-ir-logo.png" alt="RaccoonIR" width="300">
</p>

<p align="center"><em>// Purple Team Incident Response Playbook Planner</em></p>

A browser-based modelling tool for designing, analysing, and executing **operations-informed incident response playbooks** with full **MITRE ATT&CK** and **D3FEND** mapping support. Built on the RaccoonIR metamodel (based on FRIPP, Shaked et al. 2023), combining PROVE artifact-centric process modelling with dependency models and CiO-based operational metrics.

**Zero dependencies. Runs entirely in the browser. GitHub Pages compatible.**

---

## Features

### Core Modelling
- **Dependency Models** — hierarchical AND/OR/UNCONTROLLABLE paragon trees with probability propagation
- **Playbook Editor** — hierarchical incident response process modelling with drill-down navigation
- **Artifact Flow** — track evidence and data products through the playbook lifecycle
- **Roles & Actuators** — assign human and machine resources to activities

### Analysis & Simulation
- **Impact View** — side-by-side playbook + DM with ActivityImpact arrows and step-through simulation
- **Metrics Engine** — CiO (Change in Operations) computation with scope filtering
- **Critical Thresholds** — stakeholder notification system with breach detection
- **Snapshots** — capture and replay model state at any milestone

### MITRE Integration
- **MITRE ATT&CK Mapping** — link playbook activities to ATT&CK techniques (T-codes) with direct links
- **MITRE D3FEND Mapping** — map defensive countermeasures to containment/eradication activities
- **MITRE View** — dedicated tab showing all TTPs grouped by tactic with navigation to linked activities
- **Paragon-level TTP display** — see which ATT&CK/D3FEND techniques relate to each dependency model node

### Additional
- **Cross-DM References** — link paragons across multiple dependency models
- **SYMBIOSIS Module** — GQM-based security measurement framework
- **Example Library** — 14 real-world IR playbooks mapped to ATT&CK + D3FEND

---

## Quick Start

```bash
# Serve locally (any static file server works)
python -m http.server 8080
# Open http://localhost:8080
```

Or deploy directly to **GitHub Pages** — no build step required.

[Workspace preview](mockups/impact.png) · [Guided view](mockups/guide.png) · [Mobile response mode](mockups/run.png)

### First Steps

1. Click **Library** in the toolbar to load an example playbook
2. Explore **Impact View** and use **Step** to simulate how activities affect dependencies.
3. Choose **Playbooks** or **Dependency Models** to edit the diagrams. Select a node to inspect its properties.
4. Use **Metrics**, **SYMBIOSIS** and **MITRE View** to review the model.

### Workspace

- **Ctrl+K** or **Cmd+K** opens the command search. On mobile, scroll the navigation horizontally.
- **Toggle panels** hides the explorer and inspector on desktop. **Navigation** collapses the sidebar.
- **Guided view** groups tasks by phase with roles, inputs and outputs.
- **Response mode** starts in Practice. Checks reset when reloading, changing projects, undoing or redoing. Choose **Project status** to update activity states in the model and include them in saves and snapshots. Neither mode executes external actions.
- **Snapshots** compares probabilities and activity statuses between saved states or against the current model. Capture a simulation before comparing it.
- Opening `index.html` directly uses the offline catalog. Run `python3 mockups/build.py` after changing the example JSON files or HTML shell to refresh the offline catalog and isolated preview. HTTP deployments read the example JSON files directly.

---

## Example Playbooks

| File | Scenario | ATT&CK | D3FEND |
|------|----------|--------|--------|
| `phishing-t1566.json` | Phishing Attack Response | T1566, T1204, T1078 | D3-ER, D3-HD, D3-DNSDL, D3-UBA |
| `ransomware-t1486.json` | Ransomware Incident Response | T1486, T1490, T1021, T1059, T1562 | D3-NI, D3-BAN, D3-FE, D3-SYSM |
| `ransomware-pre-catch-t1486.json` | Ransomware Pre-Deployment Catch | T1486, T1566, T1071, T1219, T1547, T1053 | D3-NI, D3-MA, D3-DNSDL, D3-CR, D3-OTF, D3-EAL |
| `ransomware-post-encryption-t1486.json` | Ransomware Post-Encryption Response | T1486, T1490, T1567, T1219, T1078, T1133 | D3-NI, D3-CR, D3-MFA, D3-EAL, D3-DNSDL, D3-NTA |
| `password-spraying-t1110.json` | Password Spraying Attack | T1110.003, T1078, T1087, T1021 | D3-AL, D3-MFA, D3-AAORT, D3-CRED |
| `process-injection-t1055.json` | Process Injection Response | T1055, T1059, T1003 | D3-PSA, D3-MA, D3-EAL, D3-DLIC |
| `drive-by-compromise-t1189.json` | Drive-by Compromise Response | T1189, T1203, T1071, T1105 | D3-WF, D3-DNSDL, D3-BI, D3-UA |
| `supply-chain-t1195.json` | Supply Chain Compromise Response | T1195, T1059, T1105 | D3-SV, D3-HV, D3-NTA |
| `insider-threat-t1078.json` | Insider Threat Response | T1078, T1074, T1530 | D3-UBA, D3-AM, D3-SDA |
| `data-exfiltration-t1041.json` | Data Exfiltration Response | T1041, T1560, T1048 | D3-NTA, D3-DLP, D3-OTF |
| `credential-leakage-github-t1552.json` | Credential Leakage via Public GitHub Repository | T1552, T1078, T1213, T1021 | D3-CS, D3-OSM, D3-UGLPA, D3-CRO, D3-AL, D3-CH |
| `infostealer-rat-t1555.json` | Infostealer with RAT on Developer Workstation | T1555, T1219, T1071, T1539, T1059 | D3-OSM, D3-NTCD, D3-PSA, D3-NI, D3-CRO, D3-EAL |
| `ad-compromise-t1003.json` | Active Directory On-Premise Compromise | T1003, T1558, T1550, T1482, T1484 | D3-OSM, D3-NTCD, D3-NI, D3-AL, D3-CRO, D3-DAM |
| `endpoint-malware-t1204.json` | Endpoint Malware Detection & Response | T1204, T1059, T1547, T1053, T1036, T1027, T1071, T1055 | Process Spawn Analysis, Network Isolation, File Hashing, Application Allowlisting, DNS Denylisting |

---

## File Format

Projects save as `.raccoon-ir.json` — a single JSON file containing both the information model and representation data (node positions, zoom levels).

Additionally supports importing:
- `.raccoon` — SecMoF XML playbook format
- `.dependencymodel` — SecMoF XML dependency model format

---

## Architecture

```
index.html              App shell
css/raccoon-ir.css      Base theme and print layout
css/studio.css          Responsive workspace and dialogs
js/
  app.js                Main controller (RaccoonIRApp)
  studio.js             Workspace navigation, library, guided views and snapshots
  offline-examples.js   Generated catalog for local file access
  models.js             Data model factories & registry
  dm-editor.js          SVG dependency model editor
  pb-editor.js          SVG playbook process editor
  impact-view.js        Impact simulation view
  metrics.js            Probability & CiO computation
  metamodel-data.js     RACCOON_METAMODEL constant
  storage.js            Serialization & import/export
  help.js               Tutorial & about content
examples/
  manifest.json         Example library index
  *.json                Pre-built playbooks
```

---

## Metamodel

RaccoonIR implements a metamodel combining four packages:

| Package | Source | Purpose |
|---------|--------|---------|
| **DependencyModel** | Cherdantseva et al. 2022 | Hierarchical paragon trees with probability propagation |
| **PROVE** | Shaked et al. 2022 (ICED21) | Artifact-centric process modelling |
| **RaccoonIR** | Based on FRIPP (Shaked et al. 2023) | PlaybookProcess, ActivityImpact, CiO, MITRE mappings |
| **SYMBIOSIS** | symbiosisDM.ecore | GQM security measurement framework |

---

## Academic References

- Shaked et al. (2023). *Operations-informed incident response playbooks.* Computers & Security.
- Shaked et al. (2022). *FRIPP — A metamodel for formalised response to incidents process playbooks.* ARES 2022.
- Shaked et al. (2022). *PROVE Tool.* ICED21.
- Cherdantseva et al. (2022). *SCADA Dependency Model.*

---

## License

MIT

## Workspace checks

Run `python3 tests/workspace.py` with Firefox installed. The checks use a temporary browser profile and a loopback server, including for the autosave and project replacement tests.
